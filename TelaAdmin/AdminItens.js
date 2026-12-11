let linhas = [],
  lista = [];

async function carregar() {
  linhas = await rpc("listar_catalogo", {});
  desenhar();
}

// Junta itens fixos e cadastrados, marcando quais estão disponíveis
function montar() {
  const estado = new Map(linhas.map((l) => [l.nome, l.disponivel]));
  const novos = (tipo) => linhas.filter((l) => l.proprio && l.tipo == tipo);
  return [
    ...TEMAS.map((t) => ({ n: t.n, c: t.c, img: t.img, tipo: "tema" })),
    ...novos("tema").map((l) => ({ n: l.nome, c: l.categoria, img: l.foto, tipo: "tema" })),
    ...[...EXTRAS, ...novos("extra").map((l) => l.nome)].map((n) => ({ n, tipo: "extra" })),
  ].map((i) => ({ ...i, on: estado.get(i.n) !== false }));
}

function desenhar() {
  lista = montar();
  const linha = (i, k) => `<div class="linha">
    ${i.img ? `<img src="${i.img}" alt="">` : ""}
    <span><b>${esc(i.n)}</b><br>${esc(i.c || "")}</span>
    <button class="${i.on ? "verde" : "contorno"}" data-k="${k}">${i.on ? "Disponível" : "Indisponível"}</button></div>`;
  for (const [id, tipo] of [
    ["lt", "tema"],
    ["le", "extra"],
  ])
    $(id).innerHTML = lista.map((i, k) => (i.tipo == tipo ? linha(i, k) : "")).join("");
}

$("painel").onclick = async (e) => {
  const k = e.target.dataset.k;
  if (k === undefined) return;
  const i = lista[k];
  try {
    await rpc("admin_item_disp", { p_token: tk, p_nome: i.n, p_tipo: i.tipo, p_disp: !i.on });
    aviso("");
    await carregar();
  } catch (x) {
    falha(x);
  }
};

// ---------- Janela para cadastrar item ----------
const modal = $("m"),
  fi = $("fi");
const mostrarCampos = () => {
  $("so-tema").hidden = fi.elements.tipo.value != "tema";
};
fi.elements.tipo.onchange = mostrarCampos;
$("novo").onclick = () => {
  fi.reset();
  mostrarCampos();
  modal.showModal();
};
$("cancelar").onclick = () => modal.close();
modal.onclick = (e) => {
  const b = modal.getBoundingClientRect();
  if (
    e.target == modal &&
    (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
  )
    modal.close();
};

// Reduz a foto para ficar leve no banco
const reduzir = (arq) =>
  new Promise((ok, erro) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 700 / Math.max(img.width, img.height)),
        c = document.createElement("canvas");
      c.width = img.width * k;
      c.height = img.height * k;
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      ok(c.toDataURL("image/jpeg", 0.75));
    };
    img.onerror = erro;
    img.src = URL.createObjectURL(arq);
  });

fi.onsubmit = async (e) => {
  e.preventDefault();
  const tema = fi.elements.tipo.value == "tema",
    arq = fi.elements.foto.files[0];
  if (tema && !arq) return aviso("Escolha uma foto para o tema.");
  try {
    await rpc("admin_item_novo", {
      p_token: tk,
      p_nome: fi.elements.nome.value,
      p_tipo: fi.elements.tipo.value,
      p_categoria: tema ? fi.elements.categoria.value : "",
      p_foto: tema ? await reduzir(arq) : null,
    });
    modal.close();
    aviso("Item cadastrado.");
    await carregar();
  } catch (x) {
    falha(x);
  }
};
entrar(carregar);

const hoje = () => new Date().toLocaleDateString("sv");
let dados = [];

const tempo = (d) => {
  const m = Math.max(0, Math.round((Date.now() - new Date(d)) / 6e4));
  if (m < 1) return "Agora";
  if (m < 60) return `Há ${m} min`;
  return m < 1440 ? `Há ${Math.floor(m / 60)} h` : `Há ${Math.floor(m / 1440)} dia(s)`;
};

async function carregar() {
  dados = await rpc("admin_listar", { p_token: tk });
  desenhar();
}

// Cada pedido pode ter várias linhas (uma por tema); aqui viram um cartão só
function agrupar(linhas) {
  const m = new Map();
  for (const r of linhas) {
    if (!m.has(r.pedido)) m.set(r.pedido, { ...r, temas: [] });
    if (r.tema) m.get(r.pedido).temas.push(r.tema);
  }
  return [...m.values()];
}

function cartao(p) {
  const id = `data-p="${p.pedido}"`;
  const cancelar = `<button class="contorno" data-s="cancelado" ${id}>Cancelar</button>`;
  const botoes =
    p.status == "pendente"
      ? cancelar + `<button class="verde" data-s="confirmado" ${id}>Confirmar</button>`
      : p.status == "confirmado"
        ? cancelar
        : `<button class="contorno" data-x="${p.pedido}" aria-label="Excluir pedido"><i class="fa-solid fa-trash"></i></button>`;
  const horas = p.cancelado_em
    ? Math.max(0, Math.ceil(24 - (Date.now() - new Date(p.cancelado_em)) / 36e5))
    : 0;
  return `<article class="pedido">
    <header><span>P-${p.pedido.slice(0, 4).toUpperCase()}</span><span class="tempo">${tempo(p.criado_em)}</span></header>
    <b>${p.data_festa.split("-").reverse().join("/")} · ${esc(p.turno)}</b>
    <span>${esc(p.nome)} · <a href="tel:${esc(p.telefone)}">${esc(p.telefone)}</a></span>
    <span>${p.temas.length ? "Temas: " + esc(p.temas.join(", ")) : "Sem tema"}</span>
    ${p.itens ? `<span>${esc(p.itens)}</span>` : ""}
    <span>Entrega: ${p.entrega ? "sim, " + esc(p.endereco) : "não"}</span>
    ${p.obs ? `<span>Obs.: ${esc(p.obs)}</span>` : ""}
    ${p.status == "cancelado" ? `<span class="tempo">Exclusão automática em ${horas} h</span>` : ""}
    <div class="acoes">${botoes}</div></article>`;
}

function desenhar() {
  const dia = $("dia").value,
    lista = agrupar(dados.filter((r) => !dia || r.data_festa == dia));
  for (const s of ["pendente", "confirmado", "cancelado"]) {
    const g = lista.filter((p) => p.status == s);
    $("c-" + s).textContent = g.length;
    $("col-" + s).innerHTML = g.map(cartao).join("") || '<p class="tempo">Nenhum pedido.</p>';
  }
}

$("dia").value = hoje();
$("dia").onchange = desenhar;
$("hoje").onclick = () => {
  $("dia").value = hoje();
  desenhar();
};
$("todos").onclick = () => {
  $("dia").value = "";
  desenhar();
};
$("quadro").onclick = async (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  try {
    if (b.dataset.x) {
      if (!confirm("Excluir este pedido cancelado?")) return;
      await rpc("admin_excluir", { p_token: tk, p_pedido: b.dataset.x });
    } else {
      await rpc("admin_status", { p_token: tk, p_pedido: b.dataset.p, p_status: b.dataset.s });
    }
    aviso("");
    await carregar();
  } catch (x) {
    falha(x);
  }
};
entrar(carregar);

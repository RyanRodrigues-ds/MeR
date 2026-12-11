const escolhidos = new Set(),
  $ = (i) => document.getElementById(i),
  modal = $("d");
let cat = "",
  lim = 6,
  at = 0,
  ocup = [];

// ---------- Envio de dados para o banco ----------
const api = (p, b) =>
  fetch(URL_DB + "/rest/v1/" + p, {
    method: "POST",
    headers: { apikey: CHAVE, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify(b),
  });

// ---------- Fotos do topo e menu de temas ----------
$("bolas").innerHTML = [3, 0, 2]
  .map((i) => `<img src="${TEMAS[i].img}" alt="Decoração ${TEMAS[i].n}">`)
  .join("");
$("sub").innerHTML = ["", ...new Set(TEMAS.map((x) => x.c))]
  .map((c) => `<a data-c="${c}">${c || "Todos"}</a>`)
  .join("");

// ---------- Lista de decorações ----------
const txt = (i) => (escolhidos.has(i) ? "Remover do pedido" : "Adicionar ao pedido");
function draw() {
  const q = $("q").value.toLowerCase(),
    l = TEMAS.map((x, i) => [x, i]).filter(
      ([x]) => (!cat || x.c == cat) && (x.n + x.c).toLowerCase().includes(q),
    );
  $("g").innerHTML =
    l
      .slice(0, lim)
      .map(
        ([x, i]) =>
          `<article class="c"><img src="${x.img}" alt="Decoração ${x.n}"><h3>${x.n}</h3><span>${x.p || "Valor sob consulta"}</span><button data-i="${i}">+ Mais detalhes${escolhidos.has(i) ? " ✓" : ""}</button></article>`,
      )
      .join("") || "<p>Nenhum tema encontrado. Pergunte pelo WhatsApp.</p>";
  $("mais").hidden = l.length <= lim;
  $("lista").textContent = escolhidos.size
    ? "Temas escolhidos: " + [...escolhidos].map((i) => TEMAS[i].n).join(", ")
    : "Abra “Mais detalhes” em um tema para adicioná-lo, ou peça só mesas, cadeiras e toalhas.";
  $("n").textContent = `Meu pedido (${escolhidos.size})`;
  confere();
}

// ---------- Verifica se a data está livre ----------
function confere() {
  const dt = $("fm").elements.data.value,
    x = ocup
      .filter((o) => o.data_festa == dt && [...escolhidos].some((i) => TEMAS[i].n == o.tema))
      .map((o) => o.tema);
  $("err").textContent = x.length ? "Já reservado nessa data: " + x.join(", ") : "";
  $("alt").hidden = true;
  return !x.length;
}

// ---------- Cliques no menu e nos cartões ----------
document.onclick = (e) => {
  const k = e.target.dataset;
  if (k.c !== undefined) {
    cat = k.c;
    lim = 6;
    $("menu").open = false;
    draw();
    $("temas").scrollIntoView();
  }
  if (k.i) {
    at = +k.i;
    const x = TEMAS[at];
    $("dn").textContent = x.n;
    $("di").src = x.img;
    $("dc").textContent =
      x.c + ". " + (x.p || "Valor sob consulta") + ". Confirme pelo WhatsApp os itens do kit.";
    $("da").textContent = txt(at);
    aberto = e.target;
    aberto.textContent = aberto.textContent.replace("+", "−");
    modal.showModal();
  }
};

// ---------- Janela de detalhes ----------
let aberto;
modal.onclose = () => {
  if (aberto) aberto.textContent = aberto.textContent.replace("−", "+");
};
modal.onclick = (e) => {
  const b = modal.getBoundingClientRect();
  if (
    e.target == modal &&
    (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
  )
    modal.close();
};

// ---------- Mesas e cadeiras ----------
const mesas = (on) => {
  $("quer").value = on ? "Sim" : "Não";
  $("extras").hidden = !on;
  $("extras").disabled = !on;
};
$("quer").onchange = (e) => mesas(e.target.value == "Sim");
document.querySelector('a[href="#extras"]').onclick = () => mesas(true);
$("da").onclick = () => {
  escolhidos.has(at) ? escolhidos.delete(at) : escolhidos.add(at);
  modal.close();
  draw();
};
$("q").oninput = () => {
  lim = 6;
  draw();
};
$("mais").onclick = () => {
  lim += 6;
  draw();
};
$("fm").elements.data.onchange = confere;
const h = new Date();
$("fm").elements.data.min = new Date(h - h.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);

// ---------- Envio do pedido ----------
$("fm").onsubmit = async (e) => {
  e.preventDefault();
  if (!confere()) return;
  const v = Object.fromEntries(new FormData(e.target)),
    t = [...escolhidos].map((i) => TEMAS[i].n),
    itens = X.map((n, i) =>
      +v["x" + i] > 0 && $("quer").value == "Sim" ? `${+v["x" + i]}x ${n}` : "",
    )
      .filter(Boolean)
      .join(", "),
    ent = v.entrega == "Sim";
  if (!t.length && !itens) {
    $("err").textContent = "Escolha um tema ou informe a quantidade de algum item.";
    return;
  }
  let aviso = "Envie pelo WhatsApp para concluir.";
  if (URL_DB) {
    $("env").disabled = true;
    try {
      const r = await api("rpc/criar_pedido", {
        p_nome: v.nome,
        p_telefone: v.tel,
        p_data: v.data,
        p_obs: v.obs,
        p_temas: t,
        p_turno: v.turno,
        p_entrega: ent,
        p_endereco: ent ? v.endereco : "",
        p_itens: itens,
      });
      if (!r.ok) throw 0;
      aviso = "Pedido registrado! Avise pelo WhatsApp.";
    } catch {
      aviso = "Não foi possível registrar o pedido. Envie pelo WhatsApp.";
    }
    $("env").disabled = false;
  }
  const m = `Olá! Quero fazer um pedido.\nTemas: ${t.join(", ") || "nenhum"}\nItens: ${itens || "nenhum"}\nData da festa: ${v.data.split("-").reverse().join("/")}\nTurno: ${v.turno}\nEntrega: ${ent ? "sim, " + v.endereco : "não"}\nNome: ${v.nome}\nTelefone: ${v.tel}\nObservações: ${v.obs || "nenhuma"}`;
  $("err").textContent = aviso;
  $("alt").href = "https://wa.me/5582987381983?text=" + encodeURIComponent(m);
  $("alt").hidden = false;
};
const X = [
  "Mesa de plástico",
  "Cadeira de plástico",
  "Kit mesa e cadeiras com capas",
  "Tampão de mesa",
  "Capa de mesa",
  "Capa de cadeira",
];
$("extras").insertAdjacentHTML(
  "beforeend",
  X.map(
    (n, i) =>
      `<label>${n}<input type="number" name="x${i}" min="0" max="500" inputmode="numeric" placeholder="0"></label>`,
  ).join(""),
);
$("fm").elements.entrega.onchange = (e) => {
  const sim = e.target.value == "Sim";
  $("end").hidden = !sim;
  $("fm").elements.endereco.required = sim;
};
$("fm").oninput = () => {
  $("alt").hidden = true;
};
draw();
if (URL_DB)
  fetch(URL_DB + "/rest/v1/rpc/datas_ocupadas", { headers: { apikey: CHAVE } })
    .then((r) => r.json())
    .then((j) => {
      ocup = j;
      confere();
    })
    .catch(() => {});

$("fechar").onclick = () => modal.close();

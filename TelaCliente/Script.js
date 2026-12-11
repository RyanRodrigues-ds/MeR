const modal = $("d"),
  escolhidos = new Set(carrinho.ler());
let cat = "",
  lim = 6,
  at = 0,
  aberto;

// ---------- Fotos do topo e menu de temas ----------
function iniciar() {
  $("bolas").innerHTML = TEMAS.slice(0, 3)
    .map((t) => `<img src="${t.img}" alt="Decoração ${esc(t.n)}">`)
    .join("");
  $("sub").innerHTML = ["", ...new Set(TEMAS.map((x) => x.c))]
    .map((c) => `<a data-c="${esc(c)}">${esc(c) || "Todos"}</a>`)
    .join("");
  draw();
}

// ---------- Lista de decorações ----------
const txt = (i) => (escolhidos.has(TEMAS[i].n) ? "Remover do pedido" : "Adicionar ao pedido");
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
          `<article class="c"><img src="${x.img}" alt="Decoração ${esc(x.n)}"><h3>${esc(x.n)}</h3><span>${x.p || "Valor sob consulta"}</span><button data-i="${i}">+ Mais detalhes${escolhidos.has(x.n) ? " ✓" : ""}</button></article>`,
      )
      .join("") || "<p>Nenhum tema encontrado. Pergunte pelo WhatsApp.</p>";
  $("mais").hidden = l.length <= lim;
  contarCarrinho();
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

// ---------- Janela de detalhes ----------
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
$("fechar").onclick = () => modal.close();
$("da").onclick = () => {
  const n = TEMAS[at].n;
  escolhidos.has(n) ? escolhidos.delete(n) : escolhidos.add(n);
  carrinho.salvar(escolhidos);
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
carregarCatalogo().then(iniciar);

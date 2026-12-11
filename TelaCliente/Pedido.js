const form = $("fm");
let escolhidos = carrinho.ler(),
  ocup = [];

// ---------- Temas escolhidos ----------
function desenhar() {
  $("lista").innerHTML = escolhidos.length
    ? escolhidos
        .map((n, i) => {
          const t = TEMAS.find((x) => x.n == n);
          return `<span class="mini"><img src="${t.img}" alt="Decoração ${esc(n)}"><span>${esc(n)}</span><button type="button" data-r="${i}">Remover</button></span>`;
        })
        .join("")
    : 'Seu pedido está vazio. <a href="index.html#temas">Escolha um tema</a> ou peça só mesas, cadeiras e toalhas.';
  contarCarrinho();
  confere();
}
$("lista").onclick = (e) => {
  if (e.target.dataset.r === undefined) return;
  escolhidos.splice(+e.target.dataset.r, 1);
  carrinho.salvar(escolhidos);
  desenhar();
};

// ---------- Verifica se a data está livre ----------
function confere() {
  const dt = form.elements.data.value,
    x = ocup.filter((o) => o.data_festa == dt && escolhidos.includes(o.tema)).map((o) => o.tema);
  $("err").textContent = x.length ? "Já reservado nessa data: " + x.join(", ") : "";
  $("alt").hidden = true;
  return !x.length;
}
form.elements.data.onchange = confere;
const h = new Date();
form.elements.data.min = new Date(h - h.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);

// ---------- Mesas, cadeiras e entrega ----------
const mesas = (on) => {
  $("quer").value = on ? "Sim" : "Não";
  $("extras").hidden = !on;
  $("extras").disabled = !on;
};
$("quer").onchange = (e) => mesas(e.target.value == "Sim");
form.elements.entrega.onchange = (e) => {
  const sim = e.target.value == "Sim";
  $("end").hidden = !sim;
  form.elements.endereco.required = sim;
};
form.oninput = () => {
  $("alt").hidden = true;
};

// ---------- Envio do pedido ----------
form.onsubmit = async (e) => {
  e.preventDefault();
  if (!confere()) return;
  const v = Object.fromEntries(new FormData(form)),
    itens = extras
      .map((n, i) => (+v["x" + i] > 0 && $("quer").value == "Sim" ? `${+v["x" + i]}x ${n}` : ""))
      .filter(Boolean)
      .join(", "),
    ent = v.entrega == "Sim",
    t = [...escolhidos];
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
  // Zera o formulário e o carrinho depois do pedido
  form.reset();
  escolhidos = [];
  carrinho.salvar(escolhidos);
  mesas(false);
  $("end").hidden = true;
  form.elements.endereco.required = false;
  desenhar();
  // O link do WhatsApp já guarda a mensagem, então pode aparecer depois de zerar
  $("err").textContent = aviso;
  $("alt").href = "https://wa.me/5582987381983?text=" + encodeURIComponent(m);
  $("alt").hidden = false;
};

// ---------- Início da página ----------
(async () => {
  await carregarCatalogo();
  escolhidos = carrinho.ler().filter((n) => TEMAS.some((t) => t.n == n));
  carrinho.salvar(escolhidos);
  $("extras").insertAdjacentHTML(
    "beforeend",
    extras
      .map(
        (n, i) =>
          `<label>${esc(n)}<input type="number" name="x${i}" min="0" max="500" inputmode="numeric" placeholder="0"></label>`,
      )
      .join(""),
  );
  if (URL_DB) {
    try {
      ocup = await (
        await fetch(URL_DB + "/rest/v1/rpc/datas_ocupadas", { headers: { apikey: CHAVE } })
      ).json();
    } catch {}
  }
  if (location.search.includes("mesas")) mesas(true);
  desenhar();
})();

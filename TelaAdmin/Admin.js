const $ = (i) => document.getElementById(i);
let tk;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
async function req(f, b) {
  const r = await fetch(URL_DB + "/rest/v1/rpc/" + f, {
    method: "POST",
    headers: { apikey: CHAVE, "Content-Type": "application/json" },
    body: JSON.stringify(b),
  });
  if (!r.ok) throw r.status;
  const t = await r.text();
  return t && JSON.parse(t);
}
async function carrega() {
  const l = await req("admin_listar", { p_token: tk });
  $("l").innerHTML =
    l
      .map(
        (x) =>
          `<article><b>${esc(x.data_festa.split("-").reverse().join("/"))}: ${esc(x.turno)}, ${esc(x.tema || "sem tema")}</b><br>${esc(x.itens)}<br>Entrega: ${x.entrega ? "sim, " + esc(x.endereco) : "não"}<br>${esc(x.nome)}, ${esc(x.telefone)}<br>${esc(x.obs)}<br>Situação: ${esc(x.status)}<br><button data-id="${x.id}" data-s="confirmado">Confirmar</button> <button data-id="${x.id}" data-s="cancelado">Cancelar</button></article>`,
      )
      .join("") || "Nenhum pedido futuro.";
}
const falha = (e) =>
  ($("msg").textContent =
    e == 409
      ? "Esse tema já está confirmado nessa data."
      : "Não deu certo. Confira os dados e a configuração.");
$("login").onsubmit = async (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  try {
    tk = await req("login", {
      p_nome: f.nome.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase(),
      p_senha: f.senha,
    });
    if (!tk) {
      $("msg").textContent =
        "Nome ou senha incorretos. Após 5 erros, o acesso fica bloqueado por 15 minutos.";
      return;
    }
    e.target.reset();
    e.target.hidden = true;
    $("painel").hidden = false;
    $("msg").textContent = "";
    await carrega();
  } catch (x) {
    falha(x);
  }
};
$("novo").onsubmit = async (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  try {
    await req("admin_reservar", {
      p_token: tk,
      p_tema: f.tema,
      p_data: f.data_festa,
      p_turno: f.turno,
      p_nome: f.nome,
      p_telefone: f.telefone,
      p_itens: f.itens,
    });
    e.target.reset();
    $("msg").textContent = "Data reservada.";
    await carrega();
  } catch (x) {
    falha(x);
  }
};
$("l").onclick = async (e) => {
  const k = e.target.dataset;
  if (!k.id) return;
  try {
    await req("admin_status", { p_token: tk, p_id: +k.id, p_status: k.s });
    $("msg").textContent = "Atualizado.";
    await carrega();
  } catch (x) {
    falha(x);
  }
};

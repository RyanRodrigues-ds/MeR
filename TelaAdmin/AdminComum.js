// Funções usadas pelas três páginas do painel
const $ = (i) => document.getElementById(i);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
let tk = sessionStorage.getItem("tk");

async function rpc(nome, corpo) {
  const r = await fetch(URL_DB + "/rest/v1/rpc/" + nome, {
    method: "POST",
    headers: { apikey: CHAVE, "Content-Type": "application/json" },
    body: JSON.stringify(corpo),
  });
  if (!r.ok) throw { s: r.status, m: await r.text() };
  const t = await r.text();
  return t && JSON.parse(t);
}
const aviso = (t) => ($("msg").textContent = t);
function falha(e) {
  if (e?.m?.includes("sessão inválida")) {
    sair();
    return;
  }
  aviso(e?.s == 409 ? "Esse tema já está confirmado nessa data." : "Não deu certo. Tente de novo.");
}
function sair() {
  sessionStorage.removeItem("tk");
  location.reload();
}

// Monta o menu e o login; depois do login chama a função da página
function entrar(inicio) {
  const paginas = [
    ["Admin.html", "Festas do dia"],
    ["AdminAgendar.html", "Agendar"],
    ["AdminItens.html", "Itens"],
  ];
  $("topo").innerHTML = `
    <nav class="menu">
      ${paginas.map(([h, n]) => `<a href="${h}" class="${location.pathname.toLowerCase().endsWith(h.toLowerCase()) ? "atual" : ""}">${n}</a>`).join("")}
      <a href="#" id="sair" hidden>Sair</a>
    </nav>
    <p id="msg" role="alert"></p>
    <form id="login">
      <label>Nome<input name="nome" autocomplete="username" required /></label>
      <label>Senha<input name="senha" type="password" autocomplete="current-password" required /></label>
      <button>Entrar</button>
    </form>`;
  const abrir = async () => {
    $("login").hidden = true;
    $("painel").hidden = false;
    $("sair").hidden = false;
    $("sair").onclick = (e) => {
      e.preventDefault();
      sair();
    };
    try {
      await inicio();
    } catch (e) {
      falha(e);
    }
  };
  $("login").onsubmit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    try {
      tk = await rpc("login", {
        p_nome: f.nome.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase(),
        p_senha: f.senha,
      });
      if (!tk) {
        aviso("Nome ou senha incorretos. Após 5 erros, o acesso fica bloqueado por 15 minutos.");
        return;
      }
      sessionStorage.setItem("tk", tk);
      e.target.reset();
      aviso("");
      abrir();
    } catch (x) {
      falha(x);
    }
  };
  if (tk) abrir();
}

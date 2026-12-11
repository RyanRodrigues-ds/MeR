// Funções usadas pelas páginas do cliente
const $ = (i) => document.getElementById(i);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const TEMAS_BASE = [...TEMAS];
let extras = [...EXTRAS];

const api = (p, b) =>
  fetch(URL_DB + "/rest/v1/" + p, {
    method: "POST",
    headers: { apikey: CHAVE, "Content-Type": "application/json" },
    body: JSON.stringify(b || {}),
  });

// O carrinho fica guardado no navegador para valer entre as páginas
const carrinho = {
  ler() {
    try {
      return JSON.parse(localStorage.getItem("carrinho")) || [];
    } catch {
      return [];
    }
  },
  salvar(lista) {
    try {
      localStorage.setItem("carrinho", JSON.stringify([...lista]));
    } catch {}
  },
};
function contarCarrinho() {
  document
    .querySelectorAll(".qtd")
    .forEach((e) => (e.textContent = `Meu pedido (${carrinho.ler().length})`));
}

// Junta os itens fixos com os cadastrados pelo painel e tira os indisponíveis
async function carregarCatalogo() {
  let linhas = [];
  if (URL_DB) {
    try {
      const r = await api("rpc/listar_catalogo");
      const dados = await r.json();
      // Se o banco responder com erro, usa só os itens fixos e o site continua funcionando
      if (r.ok && Array.isArray(dados)) linhas = dados;
      else console.warn("Catálogo do banco indisponível. Rode o BD/Atualizacao_1.sql.", dados);
    } catch (e) {
      console.warn("Não foi possível ler o catálogo do banco.", e);
    }
  }
  const fora = new Set(linhas.filter((l) => !l.disponivel).map((l) => l.nome));
  const novos = (tipo) => linhas.filter((l) => l.proprio && l.tipo == tipo);
  TEMAS = [
    ...TEMAS_BASE,
    ...novos("tema").map((l) => ({ n: l.nome, c: l.categoria || "Outros", img: l.foto })),
  ].filter((t) => !fora.has(t.n));
  extras = [...EXTRAS, ...novos("extra").map((l) => l.nome)].filter((n) => !fora.has((n)));
}
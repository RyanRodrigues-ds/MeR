// Agendamento de eventos combinados fora do site
async function iniciar() {
  const linhas = await rpc("listar_catalogo", {});
  const nomes = [
    ...TEMAS.map((t) => t.n),
    ...linhas.filter((l) => l.proprio && l.tipo == "tema").map((l) => l.nome),
  ];
  $("tema").innerHTML =
    '<option value="">Sem tema</option>' + nomes.map((n) => `<option>${esc(n)}</option>`).join("");
}
$("novo").onsubmit = async (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  try {
    await rpc("admin_reservar", {
      p_token: tk,
      p_tema: f.tema,
      p_data: f.data,
      p_turno: f.turno,
      p_nome: f.nome,
      p_telefone: f.telefone,
      p_itens: f.itens,
    });
    e.target.reset();
    aviso("Agendado! O evento aparece em Festas do dia como confirmado.");
  } catch (x) {
    falha(x);
  }
};
entrar(iniciar);

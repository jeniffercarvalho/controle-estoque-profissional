export async function api(caminho, { metodo = 'GET', dados, sinal } = {}) {
  const resposta = await fetch(`/api/${caminho}`, {
    method: metodo,
    signal: sinal,
    headers: dados === undefined ? {} : { 'Content-Type': 'application/json' },
    body: dados === undefined ? undefined : JSON.stringify(dados),
  });
  const resultado = await resposta.json();
  if (!resposta.ok) {
    const erro = new Error(resultado.mensagem);
    erro.campos = resultado.campos ?? {};
    throw erro;
  }
  return resultado;
}

export function formatarCnpj(cnpj) {
  return cnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
}

export function formatarPreco(centavos) {
  if (centavos === null) return '—';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(centavos / 100);
}

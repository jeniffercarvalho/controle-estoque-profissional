export class ErroHttp extends Error {
  constructor(status, mensagem, campos) {
    super(mensagem);
    this.status = status;
    this.campos = campos;
  }
}

export function responder(resposta, status, dados, cabecalhos = {}) {
  resposta.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...cabecalhos,
  });
  resposta.end(JSON.stringify(dados));
}

export async function lerJson(requisicao) {
  if (requisicao.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    throw new ErroHttp(415, 'Envie os dados como application/json.');
  }

  const partes = [];
  let tamanho = 0;
  // O limite comporta uma imagem de 1 MiB após a conversão para Base64.
  for await (const parte of requisicao.iterator({ destroyOnReturn: false })) {
    tamanho += parte.length;
    if (tamanho > 1_500_000) {
      requisicao.resume();
      throw new ErroHttp(413, 'O tamanho da requisição excede o limite.');
    }
    partes.push(parte);
  }

  try {
    const dados = JSON.parse(Buffer.concat(partes).toString('utf8'));
    if (dados && typeof dados === 'object' && !Array.isArray(dados)) return dados;
  } catch {
    // A mesma mensagem vale para JSON malformado e para um corpo que não seja objeto.
  }
  throw new ErroHttp(400, 'Envie um objeto JSON válido.');
}

export function validarId(valor) {
  const id = Number(valor);
  if (!/^\d+$/.test(String(valor)) || !Number.isSafeInteger(id) || id < 1) {
    throw new ErroHttp(400, 'Informe um identificador válido.');
  }
  return id;
}

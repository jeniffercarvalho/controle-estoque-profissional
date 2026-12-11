import { ErroHttp } from './http.js';

function texto(valor) {
  return typeof valor === 'string' ? valor.trim() : '';
}

function obrigatorio(campos, nome, valor, rotulo, limite = 150) {
  if (!valor) campos[nome] = `Informe ${rotulo}.`;
  else if (valor.length > limite) campos[nome] = `Use até ${limite} caracteres.`;
  return valor;
}

function validarCampos(campos) {
  if (Object.keys(campos).length) {
    throw new ErroHttp(400, 'Confira os campos destacados.', campos);
  }
}

export function validarProduto(dados) {
  const campos = {};
  const nome = obrigatorio(campos, 'nome', texto(dados.nome), 'o nome do produto');
  const descricao = obrigatorio(campos, 'descricao', texto(dados.descricao), 'a descrição', 2000);
  const categoria = obrigatorio(campos, 'categoria', texto(dados.categoria), 'a categoria');
  const codigoBarras = dados.codigoBarras == null || dados.codigoBarras === ''
    ? null : texto(dados.codigoBarras);
  const quantidade = dados.quantidade ?? 0;
  const precoCentavos = dados.precoCentavos ?? null;
  const dataValidade = dados.dataValidade === '' ? null : dados.dataValidade ?? null;
  const imagem = dados.imagem ?? null;

  if (codigoBarras !== null && !/^\d{1,32}$/.test(codigoBarras)) {
    campos.codigoBarras = 'Informe de 1 a 32 dígitos.';
  }
  if (!Number.isSafeInteger(quantidade) || quantidade < 0) {
    campos.quantidade = 'Informe uma quantidade inteira maior ou igual a zero.';
  }
  if (precoCentavos !== null && (!Number.isSafeInteger(precoCentavos) || precoCentavos < 0 || precoCentavos > 99_999_999_999)) {
    campos.precoCentavos = 'Informe um preço válido de até R$ 999.999.999,99.';
  }
  if (dataValidade !== null && !dataValida(dataValidade)) {
    campos.dataValidade = 'Informe uma data válida.';
  }
  if (imagem !== null && !imagemValida(imagem)) {
    campos.imagem = 'Selecione uma imagem JPEG, PNG ou WebP de até 1 MB.';
  }

  validarCampos(campos);
  return { nome, descricao, codigoBarras, quantidade, categoria, precoCentavos, dataValidade, imagem };
}

function dataValida(valor) {
  if (typeof valor !== 'string' || !/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const data = new Date(valor);
  return Number.isFinite(data.getTime()) && data.toISOString().startsWith(valor);
}

function imagemValida(imagem) {
  if (typeof imagem !== 'string') return false;
  const partes = /^data:image\/(jpeg|png|webp);base64,([A-Za-z\d+/]+={0,2})$/.exec(imagem);
  if (!partes || partes[2].length % 4 !== 0) return false;
  const dados = Buffer.from(partes[2], 'base64');
  if (dados.length > 1_048_576) return false;

  // Confere a assinatura do arquivo além do tipo informado pelo navegador.
  if (partes[1] === 'jpeg') return dados.subarray(0, 3).toString('hex') === 'ffd8ff';
  if (partes[1] === 'png') return dados.subarray(0, 8).toString('hex') === '89504e470d0a1a0a';
  return dados.toString('ascii', 0, 4) === 'RIFF' && dados.toString('ascii', 8, 12) === 'WEBP';
}

export function validarFornecedor(dados) {
  const campos = {};
  const nomeEmpresa = obrigatorio(campos, 'nomeEmpresa', texto(dados.nomeEmpresa), 'o nome da empresa');
  const endereco = obrigatorio(campos, 'endereco', texto(dados.endereco), 'o endereço', 500);
  const contatoPrincipal = obrigatorio(campos, 'contatoPrincipal', texto(dados.contatoPrincipal), 'o contato principal');
  const email = texto(dados.email);
  const telefone = texto(dados.telefone);
  const cnpjInformado = texto(dados.cnpj);
  const cnpj = cnpjInformado.replace(/\D/g, '');

  if (!/^(\d{14}|\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2})$/.test(cnpjInformado) || !cnpjValido(cnpj)) {
    campos.cnpj = 'Informe um CNPJ numérico com dígitos verificadores válidos.';
  }
  if (!/^[\d()+\s-]+$/.test(telefone) || !/^\d{10,11}$/.test(telefone.replace(/\D/g, ''))) {
    campos.telefone = 'Informe o telefone com DDD.';
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    campos.email = 'Informe um e-mail válido.';
  }

  validarCampos(campos);
  return { nomeEmpresa, cnpj, endereco, telefone, email, contatoPrincipal };
}

function cnpjValido(cnpj) {
  if (!/^\d{14}$/.test(cnpj) || /^(\d)\1+$/.test(cnpj)) return false;
  const digitos = Array.from(cnpj, Number);
  const pesos = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  // O primeiro cálculo usa os 12 dígitos da base e o segundo inclui o primeiro verificador.
  for (const posicao of [12, 13]) {
    const soma = pesos.slice(13 - posicao)
      .reduce((total, peso, indice) => total + peso * digitos[indice], 0);
    const resto = soma % 11;
    if (digitos[posicao] !== (resto < 2 ? 0 : 11 - resto)) return false;
  }
  return true;
}

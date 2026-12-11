import { criarCadastro } from './cadastros.js';
import { validarProduto } from '../validacao.js';

export function controlarProdutos(banco) {
  return criarCadastro(banco, {
    tabela: 'produtos',
    nome: 'Produto',
    colunas: ['nome', 'descricao', 'codigoBarras', 'quantidade', 'categoria', 'precoCentavos', 'dataValidade', 'imagem'],
    validar: validarProduto,
    chave: 'codigoBarras',
    duplicado: 'Produto com este código de barras já está cadastrado!',
  });
}

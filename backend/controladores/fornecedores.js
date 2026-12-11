import { criarCadastro } from './cadastros.js';
import { validarFornecedor } from '../validacao.js';

export function controlarFornecedores(banco) {
  return criarCadastro(banco, {
    tabela: 'fornecedores',
    nome: 'Fornecedor',
    colunas: ['nomeEmpresa', 'cnpj', 'endereco', 'telefone', 'email', 'contatoPrincipal'],
    validar: validarFornecedor,
    chave: 'cnpj',
    duplicado: 'Fornecedor com esse CNPJ já está cadastrado!',
  });
}

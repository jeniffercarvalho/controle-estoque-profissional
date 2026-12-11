import { ErroHttp } from '../http.js';

export function controlarAssociacoes(banco, produtos, fornecedores) {
  const porProduto = banco.prepare(`
    SELECT f.id, f.nomeEmpresa, f.cnpj FROM fornecedores f
    JOIN produto_fornecedor v ON v.fornecedorId = f.id
    WHERE v.produtoId = ? ORDER BY f.nomeEmpresa COLLATE NOCASE, f.id
  `);
  const porFornecedor = banco.prepare(`
    SELECT p.id, p.nome, p.codigoBarras, p.quantidade FROM produtos p
    JOIN produto_fornecedor v ON v.produtoId = p.id
    WHERE v.fornecedorId = ? ORDER BY p.nome COLLATE NOCASE, p.id
  `);
  const associar = banco.prepare(`
    INSERT INTO produto_fornecedor (produtoId, fornecedorId) VALUES (?, ?)
    ON CONFLICT (produtoId, fornecedorId) DO NOTHING
  `);
  const desassociar = banco.prepare(`
    DELETE FROM produto_fornecedor WHERE produtoId = ? AND fornecedorId = ?
  `);

  return {
    listarFornecedores(produtoId) {
      produtos.obter(produtoId);
      return porProduto.all(produtoId);
    },
    listarProdutos(fornecedorId) {
      fornecedores.obter(fornecedorId);
      return porFornecedor.all(fornecedorId);
    },
    associar(produtoId, fornecedorId) {
      produtos.obter(produtoId);
      fornecedores.obter(fornecedorId);
      if (!associar.run(produtoId, fornecedorId).changes) {
        throw new ErroHttp(409, 'Fornecedor já está associado a este produto!');
      }
    },
    desassociar(produtoId, fornecedorId) {
      produtos.obter(produtoId);
      fornecedores.obter(fornecedorId);
      if (!desassociar.run(produtoId, fornecedorId).changes) {
        throw new ErroHttp(404, 'Vínculo entre produto e fornecedor não encontrado.');
      }
    },
  };
}

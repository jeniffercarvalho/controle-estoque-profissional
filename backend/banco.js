import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export function abrirBanco(arquivo = resolve('dados', 'estoque.sqlite')) {
  if (arquivo !== ':memory:') mkdirSync(dirname(arquivo), { recursive: true });
  const banco = new DatabaseSync(arquivo);

  // A exclusão de um cadastro também limpa os vínculos relacionados.
  banco.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS produtos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      descricao TEXT NOT NULL,
      codigoBarras TEXT UNIQUE,
      quantidade INTEGER NOT NULL DEFAULT 0 CHECK (quantidade >= 0),
      categoria TEXT NOT NULL,
      precoCentavos INTEGER CHECK (precoCentavos >= 0),
      dataValidade TEXT,
      imagem TEXT
    ) STRICT;
    CREATE TABLE IF NOT EXISTS fornecedores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nomeEmpresa TEXT NOT NULL,
      cnpj TEXT NOT NULL UNIQUE,
      endereco TEXT NOT NULL,
      telefone TEXT NOT NULL,
      email TEXT NOT NULL,
      contatoPrincipal TEXT NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS produto_fornecedor (
      produtoId INTEGER REFERENCES produtos(id) ON DELETE CASCADE,
      fornecedorId INTEGER REFERENCES fornecedores(id) ON DELETE CASCADE,
      PRIMARY KEY (produtoId, fornecedorId)
    ) STRICT;
    CREATE INDEX IF NOT EXISTS idx_vinculos_fornecedor
      ON produto_fornecedor(fornecedorId, produtoId);
  `);
  return banco;
}

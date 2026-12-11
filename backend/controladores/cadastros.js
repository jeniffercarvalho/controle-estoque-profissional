import { ErroHttp } from '../http.js';

export function criarCadastro(banco, { tabela, nome, colunas, validar, chave, duplicado }) {
  const listar = banco.prepare(`SELECT * FROM ${tabela} ORDER BY ${colunas[0]} COLLATE NOCASE, id`);
  const buscar = banco.prepare(`SELECT * FROM ${tabela} WHERE id = ?`);
  const inserir = banco.prepare(`
    INSERT INTO ${tabela} (${colunas.join(', ')})
    VALUES (${colunas.map(() => '?').join(', ')}) RETURNING *
  `);
  const atualizar = banco.prepare(`
    UPDATE ${tabela} SET ${colunas.map(coluna => `${coluna} = ?`).join(', ')}
    WHERE id = ? RETURNING *
  `);
  const excluir = banco.prepare(`DELETE FROM ${tabela} WHERE id = ?`);

  function obter(id) {
    const item = buscar.get(id);
    if (!item) throw new ErroHttp(404, `${nome} não encontrado.`);
    return item;
  }

  function salvar(dados, id) {
    const registro = validar(dados);
    const valores = colunas.map(coluna => registro[coluna]);
    try {
      return id === undefined ? inserir.get(...valores) : atualizar.get(...valores, id);
    } catch (erro) {
      // SQLite garante a unicidade inclusive quando duas requisições chegam juntas.
      if (erro.errcode === 2067) throw new ErroHttp(409, duplicado, { [chave]: duplicado });
      throw erro;
    }
  }

  return {
    listar: () => listar.all(),
    obter,
    criar: dados => salvar(dados),
    atualizar(id, dados) {
      obter(id);
      return salvar(dados, id);
    },
    excluir(id) {
      if (!excluir.run(id).changes) throw new ErroHttp(404, `${nome} não encontrado.`);
    },
    mensagens: {
      criado: `${nome} cadastrado com sucesso!`,
      atualizado: `${nome} atualizado com sucesso!`,
      excluido: `${nome} excluído com sucesso!`,
    },
  };
}

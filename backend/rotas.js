import { controlarProdutos } from './controladores/produtos.js';
import { controlarFornecedores } from './controladores/fornecedores.js';
import { controlarAssociacoes } from './controladores/associacoes.js';
import { ErroHttp, lerJson, responder, validarId } from './http.js';

export function criarRotas(banco, responderAlteracao = responder) {
  const produtos = controlarProdutos(banco);
  const fornecedores = controlarFornecedores(banco);
  const associacoes = controlarAssociacoes(banco, produtos, fornecedores);

  return async (requisicao, resposta, caminho) => {
    const rota = /^\/api\/(produtos|fornecedores)(?:\/([^/]+))?(?:\/(produtos|fornecedores)(?:\/([^/]+))?)?\/?$/.exec(caminho);
    if (!rota) throw new ErroHttp(404, 'Rota da API não encontrada.');
    const [, recurso, identificador, vinculo, identificadorVinculado] = rota;
    const id = identificador === undefined ? undefined : validarId(identificador);

    if (!vinculo) {
      const cadastro = recurso === 'produtos' ? produtos : fornecedores;
      const base = `/api/${recurso}`;
      if (requisicao.method === 'GET') {
        return responder(resposta, 200, id === undefined ? cadastro.listar() : cadastro.obter(id));
      }
      if (id === undefined && requisicao.method === 'POST') {
        const item = cadastro.criar(await lerJson(requisicao));
        return responderAlteracao(resposta, 201, { ...item, mensagem: cadastro.mensagens.criado }, {
          Location: `${base}/${item.id}`,
        });
      }
      if (id !== undefined && requisicao.method === 'PUT') {
        const item = cadastro.atualizar(id, await lerJson(requisicao));
        return responderAlteracao(resposta, 200, { ...item, mensagem: cadastro.mensagens.atualizado });
      }
      if (id !== undefined && requisicao.method === 'DELETE') {
        cadastro.excluir(id);
        return responderAlteracao(resposta, 200, { mensagem: cadastro.mensagens.excluido });
      }
      return metodoIndisponivel(resposta, id === undefined ? 'GET, POST' : 'GET, PUT, DELETE');
    }

    // A mesma relação pode ser consultada pelos dois lados.
    if (recurso === 'fornecedores' && vinculo === 'produtos' && identificadorVinculado === undefined) {
      if (requisicao.method !== 'GET') return metodoIndisponivel(resposta, 'GET');
      return responder(resposta, 200, associacoes.listarProdutos(id));
    }
    if (recurso === 'produtos' && vinculo === 'fornecedores') {
      if (identificadorVinculado === undefined) {
        if (requisicao.method === 'GET') {
          return responder(resposta, 200, associacoes.listarFornecedores(id));
        }
        if (requisicao.method === 'POST') {
          const { fornecedorId } = await lerJson(requisicao);
          associacoes.associar(id, validarId(fornecedorId));
          return responderAlteracao(resposta, 201, { mensagem: 'Fornecedor associado com sucesso ao produto!' });
        }
        return metodoIndisponivel(resposta, 'GET, POST');
      }
      if (requisicao.method !== 'DELETE') return metodoIndisponivel(resposta, 'DELETE');
      associacoes.desassociar(id, validarId(identificadorVinculado));
      return responderAlteracao(resposta, 200, { mensagem: 'Fornecedor desassociado com sucesso!' });
    }
    throw new ErroHttp(404, 'Rota da API não encontrada.');
  };
}

function metodoIndisponivel(resposta, metodos) {
  responder(resposta, 405, { mensagem: 'Método HTTP indisponível para esta rota.' }, { Allow: metodos });
}

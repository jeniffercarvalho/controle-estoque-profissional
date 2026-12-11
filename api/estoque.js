import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { abrirBanco } from '../backend/banco.js';
import { bancoRemoto } from '../backend/banco-remoto.js';
import { criarRotas } from '../backend/rotas.js';
import { ErroHttp, responder } from '../backend/http.js';

export function criarApiNuvem(armazenamento = bancoRemoto) {
  return async (requisicao, resposta) => {
    let pasta;
    let banco;
    try {
      const url = new URL(requisicao.url, 'http://localhost');
      const rotaReescrita = url.searchParams.get('rotaEstoque');
      const caminho = rotaReescrita ? `/api/${rotaReescrita}` : url.pathname;
      const versao = await armazenamento.ler();
      pasta = await mkdtemp(join(tmpdir(), 'estoque-'));
      const arquivo = join(pasta, 'estoque.sqlite');
      if (versao) await writeFile(arquivo, versao.dados);
      banco = abrirBanco(arquivo);

      const atender = criarRotas(banco, async (res, status, dados, cabecalhos) => {
        // A API só informa sucesso depois de guardar o SQLite no armazenamento persistente.
        banco.close();
        banco = undefined;
        await armazenamento.gravar(await readFile(arquivo), versao?.etag);
        responder(res, status, dados, cabecalhos);
      });
      await atender(requisicao, resposta, caminho);
    } catch (erro) {
      if (erro instanceof ErroHttp) {
        responder(resposta, erro.status, { mensagem: erro.message, campos: erro.campos });
      } else {
        console.error(erro);
        responder(resposta, 500, { mensagem: 'Falha ao acessar o estoque.' });
      }
    } finally {
      banco?.close();
      if (pasta) await rm(pasta, { recursive: true, force: true }).catch(console.error);
    }
  };
}

export default criarApiNuvem();

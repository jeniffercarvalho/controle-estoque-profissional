import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { abrirBanco } from './backend/banco.js';
import { criarRotas } from './backend/rotas.js';
import { ErroHttp, responder } from './backend/http.js';

const tipos = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};

export function criarServidor(banco) {
  const atenderApi = criarRotas(banco);
  return createServer(async (requisicao, resposta) => {
    try {
      const caminho = new URL(requisicao.url, 'http://localhost').pathname;
      if (caminho === '/api' || caminho.startsWith('/api/')) {
        await atenderApi(requisicao, resposta, caminho);
      } else {
        await servirInterface(requisicao, resposta, caminho);
      }
    } catch (erro) {
      if (erro instanceof ErroHttp) {
        responder(resposta, erro.status, { mensagem: erro.message, campos: erro.campos });
      } else {
        console.error(erro);
        responder(resposta, 500, { mensagem: 'Ocorreu um erro no servidor.' });
      }
    }
  });
}

async function servirInterface(requisicao, resposta, caminho) {
  const arquivo = caminho === '/' ? 'index.html' : caminho.slice(1);
  // Somente os arquivos da compilação são servidos pelo HTTP.
  if (arquivo !== 'index.html' && !/^assets\/[\w-]+\.(js|css)$/.test(arquivo)) {
    throw new ErroHttp(404, 'Página não encontrada.');
  }
  if (!['GET', 'HEAD'].includes(requisicao.method)) {
    return responder(resposta, 405, { mensagem: 'Método HTTP indisponível.' }, { Allow: 'GET, HEAD' });
  }
  let conteudo;
  try {
    conteudo = await readFile(new URL(`./frontend/dist/${arquivo}`, import.meta.url));
  } catch (erro) {
    if (erro.code !== 'ENOENT') throw erro;
    if (arquivo === 'index.html') throw new ErroHttp(503, 'Compile a interface com npm run build ou execute npm start.');
    throw new ErroHttp(404, 'Arquivo não encontrado.');
  }
  resposta.writeHead(200, { 'Content-Type': tipos[extname(arquivo)], 'Content-Length': conteudo.length });
  resposta.end(requisicao.method === 'HEAD' ? undefined : conteudo);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const porta = Number(process.env.PORT ?? 3000);
  const servidor = criarServidor(abrirBanco(process.env.ESTOQUE_BANCO));
  servidor.listen(porta, '127.0.0.1', () => {
    console.log(`Controle de estoque em http://localhost:${servidor.address().port}/`);
  });
}

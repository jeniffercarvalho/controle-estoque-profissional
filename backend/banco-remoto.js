import { BlobPreconditionFailedError, get, put } from '@vercel/blob';
import { ErroHttp } from './http.js';

const caminho = 'estoque.sqlite';
const limiteEmBytes = 32 * 1024 * 1024;

export const bancoRemoto = {
  async ler() {
    const resultado = await get(caminho, { access: 'private', useCache: false });
    if (!resultado) return null;
    const dados = Buffer.from(await new Response(resultado.stream).arrayBuffer());
    return { dados, etag: resultado.blob.etag };
  },

  async gravar(dados, etag) {
    if (dados.length > limiteEmBytes) {
      throw new ErroHttp(413, 'O banco do projeto atingiu o limite de armazenamento.');
    }
    try {
      // O ETag impede que duas alterações simultâneas sobrescrevam uma à outra.
      await put(caminho, dados, {
        access: 'private',
        contentType: 'application/vnd.sqlite3',
        addRandomSuffix: false,
        allowOverwrite: Boolean(etag),
        ifMatch: etag,
      });
    } catch (erro) {
      let conflito = erro instanceof BlobPreconditionFailedError;
      // Duas primeiras gravações podem competir pela criação do mesmo arquivo.
      if (!conflito && !etag) {
        const existente = await get(caminho, { access: 'private', useCache: false });
        await existente?.stream?.cancel();
        conflito = Boolean(existente);
      }
      if (conflito) throw new ErroHttp(409, 'Outro cadastro acabou de ser atualizado. Tente novamente.');
      throw erro;
    }
  },
};

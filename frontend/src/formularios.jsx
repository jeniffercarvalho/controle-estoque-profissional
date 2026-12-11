import React, { useEffect, useState } from 'react';
import { Aviso, Campo } from './componentes.jsx';
import { formatarCnpj } from './api.js';

const categorias = ['Eletrônicos', 'Alimentos', 'Vestuário', 'Papelaria', 'Limpeza', 'Outros'];
const limiteImagem = 1_048_576;
const tiposImagem = ['image/png', 'image/jpeg', 'image/webp'];
const camposFornecedor = [
  { nome: 'nomeEmpresa', titulo: 'Nome da empresa', placeholder: 'Insira o nome da empresa', maxLength: 150 },
  { nome: 'cnpj', titulo: 'CNPJ', placeholder: '00.000.000/0000-00', maxLength: 18, inputMode: 'numeric' },
  { nome: 'telefone', titulo: 'Telefone', placeholder: '(00) 00000-0000', type: 'tel', maxLength: 25 },
  { nome: 'email', titulo: 'E-mail', placeholder: 'exemplo@fornecedor.com', type: 'email', maxLength: 254 },
  { nome: 'contatoPrincipal', titulo: 'Contato principal', placeholder: 'Nome do contato principal', maxLength: 150 },
];

function decimalEmCentavos(valor) {
  if (!valor) return null;
  if (!/^\d{1,9}(?:[.,]\d{1,2})?$/.test(valor)) {
    const erro = new Error('Confira os campos destacados.');
    erro.campos = { precoCentavos: 'Use até nove dígitos e duas casas decimais. Exemplo 39,90.' };
    throw erro;
  }
  const [reais, fracao = ''] = valor.replace(',', '.').split('.');
  return Number(reais) * 100 + Number(fracao.padEnd(2, '0'));
}

function lerImagem(arquivo) {
  return new Promise((resolver, rejeitar) => {
    const leitor = new FileReader();
    leitor.onload = () => resolver(leitor.result);
    leitor.onerror = () => rejeitar(new Error('Não foi possível ler a imagem.'));
    leitor.readAsDataURL(arquivo);
  });
}

async function prepararImagem(arquivo) {
  if (!tiposImagem.includes(arquivo.type)) throw new Error('Selecione uma imagem JPEG, PNG ou WebP.');
  if (arquivo.size <= limiteImagem) return lerImagem(arquivo);

  const imagem = await createImageBitmap(arquivo).catch(() => {
    throw new Error('Não foi possível abrir a imagem. Tente outro arquivo.');
  });
  try {
    const canvas = document.createElement('canvas');
    const contexto = canvas.getContext('2d', { alpha: false });
    if (!contexto) throw new Error('Não foi possível reduzir a imagem neste navegador.');

    // Reduz a foto no navegador antes de enviar para a API, que aceita até 1 MiB.
    for (const tamanho of [1000, 600]) {
      const escala = Math.min(1, tamanho / Math.max(imagem.width, imagem.height));
      canvas.width = Math.max(1, Math.round(imagem.width * escala));
      canvas.height = Math.max(1, Math.round(imagem.height * escala));
      contexto.fillStyle = '#fff';
      contexto.fillRect(0, 0, canvas.width, canvas.height);
      contexto.drawImage(imagem, 0, 0, canvas.width, canvas.height);
      const reduzida = await new Promise(resolver => canvas.toBlob(resolver, 'image/jpeg', 0.82));
      if (reduzida?.size && reduzida.size <= limiteImagem) return lerImagem(reduzida);
    }
    throw new Error('Não foi possível reduzir a imagem para até 1 MB.');
  } finally {
    imagem.close();
  }
}

export function Formulario({ tipo, registro, salvar, fechar }) {
  const produto = tipo === 'produtos';
  const [erros, setErros] = useState({});
  const [mensagem, setMensagem] = useState('');
  const [salvando, setSalvando] = useState(false);
  const categoriaAtual = registro?.categoria ?? '';
  const categoriaPadrao = !categoriaAtual || categorias.includes(categoriaAtual) ? categoriaAtual : 'customizada';
  const [categoria, setCategoria] = useState(categoriaPadrao);
  const [manterImagem, setManterImagem] = useState(Boolean(registro?.imagem));
  const [previaNova, setPreviaNova] = useState('');
  const previa = previaNova || (manterImagem ? registro?.imagem : '');

  useEffect(() => {
    if (previaNova) return () => URL.revokeObjectURL(previaNova);
  }, [previaNova]);

  function selecionarImagem(evento) {
    const arquivo = evento.target.files[0];
    setPreviaNova(tiposImagem.includes(arquivo?.type) ? URL.createObjectURL(arquivo) : '');
    setErros(atuais => ({ ...atuais, imagem: undefined }));
  }

  function atributos(nome) {
    return {
      id: nome, name: nome,
      'aria-invalid': erros[nome] ? true : undefined,
      'aria-describedby': erros[nome] ? `${nome}-erro` : undefined,
    };
  }

  async function enviar(evento) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const dados = Object.fromEntries(new FormData(formulario));
    setSalvando(true);
    setMensagem('');
    setErros({});
    try {
      if (produto) {
        dados.quantidade = dados.quantidade === '' ? 0 : Number(dados.quantidade);
        dados.precoCentavos = decimalEmCentavos(dados.precoCentavos.trim());
        dados.categoria = categoria === 'customizada' ? dados.outraCategoria : categoria;
        delete dados.outraCategoria;
        const arquivo = dados.imagem;
        try {
          dados.imagem = arquivo?.name ? await prepararImagem(arquivo) : manterImagem ? registro.imagem : null;
        } catch (falha) {
          const erro = new Error('Confira os campos destacados.');
          erro.campos = { imagem: falha.message };
          throw erro;
        }
      }
      await salvar(dados);
    } catch (erro) {
      setErros(erro.campos ?? {});
      setMensagem(erro.message);
      let primeiroCampo = Object.keys(erro.campos ?? {})[0];
      if (primeiroCampo === 'categoria' && categoria === 'customizada') primeiroCampo = 'outraCategoria';
      if (primeiroCampo) requestAnimationFrame(() => formulario.elements.namedItem(primeiroCampo)?.focus());
    } finally {
      setSalvando(false);
    }
  }

  return (
    <section className="painel formulario" aria-labelledby="titulo-formulario">
      <h2 id="titulo-formulario">{registro ? 'Editar' : 'Cadastro de'} {produto ? 'produto' : 'fornecedor'}</h2>
      <Aviso mensagem={mensagem} erro />
      <form onSubmit={enviar}>
        <fieldset disabled={salvando} className="campos">
          {produto ? <>
            <Campo nome="nome" titulo="Nome do produto" erro={erros.nome}>
              <input {...atributos('nome')} defaultValue={registro?.nome} maxLength={150} required autoFocus />
            </Campo>
            <Campo nome="codigoBarras" titulo="Código de barras (opcional)" erro={erros.codigoBarras}>
              <input {...atributos('codigoBarras')} defaultValue={registro?.codigoBarras ?? ''} inputMode="numeric" maxLength={32} />
            </Campo>
            <Campo nome="descricao" titulo="Descrição" erro={erros.descricao} largo>
              <textarea {...atributos('descricao')} defaultValue={registro?.descricao} rows={3} maxLength={2000} required />
            </Campo>
            <Campo nome="categoria" titulo="Categoria" erro={categoria === 'customizada' ? undefined : erros.categoria}>
              <select {...atributos('categoria')} value={categoria} onChange={evento => setCategoria(evento.target.value)} required>
                <option value="">Selecione</option>
                {categorias.map(item => <option key={item}>{item}</option>)}
                <option value="customizada">Especificar outra</option>
              </select>
            </Campo>
            {categoria === 'customizada' && <Campo nome="outraCategoria" titulo="Nome da categoria" erro={erros.categoria}>
              <input {...atributos('outraCategoria')} aria-invalid={Boolean(erros.categoria)}
                aria-describedby={erros.categoria ? 'outraCategoria-erro' : undefined}
                defaultValue={categoriaPadrao === 'customizada' ? categoriaAtual : ''} maxLength={150} required />
            </Campo>}
            <Campo nome="quantidade" titulo="Quantidade em estoque" erro={erros.quantidade}>
              <input {...atributos('quantidade')} type="number" min="0" step="1" defaultValue={registro?.quantidade ?? 0} />
            </Campo>
            <Campo nome="precoCentavos" titulo="Preço (R$, opcional)" erro={erros.precoCentavos}>
              <input {...atributos('precoCentavos')} inputMode="decimal" placeholder="0,00"
                defaultValue={registro?.precoCentavos == null ? '' : (registro.precoCentavos / 100).toFixed(2).replace('.', ',')} />
            </Campo>
            <Campo nome="dataValidade" titulo="Data de validade (opcional)" erro={erros.dataValidade}>
              <input {...atributos('dataValidade')} type="date" defaultValue={registro?.dataValidade ?? ''} />
            </Campo>
            <Campo nome="imagem" titulo="Imagem (opcional)" erro={erros.imagem} largo>
              <input {...atributos('imagem')} type="file" accept="image/jpeg,image/png,image/webp"
                onChange={selecionarImagem}
                aria-describedby={erros.imagem ? 'imagem-erro imagem-ajuda' : 'imagem-ajuda'} />
              <small id="imagem-ajuda">Fotos acima de 1 MB são reduzidas automaticamente.</small>
              {previa && <img key={previa} className="produto-previa" src={previa} alt="Prévia da imagem do produto"
                onError={evento => { evento.currentTarget.hidden = true; }} />}
              {registro?.imagem && <label className="check">
                <input type="checkbox" checked={manterImagem} onChange={evento => setManterImagem(evento.target.checked)} />
                Manter imagem atual quando nenhum arquivo novo for enviado
              </label>}
            </Campo>
          </> : <>
            {camposFornecedor.map(({ nome, titulo, ...opcoes }, indice) => (
              <Campo key={nome} nome={nome} titulo={titulo} erro={erros[nome]}>
                <input {...atributos(nome)} {...opcoes}
                  defaultValue={nome === 'cnpj' && registro ? formatarCnpj(registro.cnpj) : registro?.[nome]}
                  required autoFocus={indice === 0} />
              </Campo>
            ))}
            <Campo nome="endereco" titulo="Endereço" erro={erros.endereco} largo>
              <textarea {...atributos('endereco')} defaultValue={registro?.endereco} maxLength={500} rows={3} required />
            </Campo>
          </>}
        </fieldset>
        <div className="acoes formulario-acoes">
          <button type="submit" disabled={salvando}>{salvando ? 'Salvando…' : registro ? 'Salvar alterações' : 'Cadastrar'}</button>
          <button type="button" className="secundario" onClick={fechar} disabled={salvando}>Cancelar</button>
        </div>
      </form>
    </section>
  );
}

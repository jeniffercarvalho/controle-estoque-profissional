import React, { useEffect, useState } from 'react';
import { api, formatarCnpj, formatarPreco } from './api.js';
import { Aviso, Tabela, Vazio } from './componentes.jsx';
import { Formulario } from './formularios.jsx';

const numeros = new Intl.NumberFormat('pt-BR');

export function Cadastros({ tipo, abrirVinculos }) {
  const produto = tipo === 'produtos';
  const nome = produto ? 'produto' : 'fornecedor';
  const titulo = produto ? 'Produtos' : 'Fornecedores';
  const [itens, setItens] = useState([]);
  const [busca, setBusca] = useState('');
  const [categoria, setCategoria] = useState('');
  const [formulario, setFormulario] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [excluindo, setExcluindo] = useState(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    const controle = new AbortController();
    api(tipo, { sinal: controle.signal })
      .then(setItens)
      .catch(erro => {
        if (!controle.signal.aborted) setAviso({ mensagem: erro.message, erro: true });
      })
      .finally(() => {
        if (!controle.signal.aborted) setCarregando(false);
      });
    return () => controle.abort();
  }, [tipo]);

  function abrirFormulario(item) {
    setAviso(null);
    setFormulario(item);
  }

  async function salvar(dados) {
    const id = formulario.id;
    const { mensagem, ...registro } = await api(id ? `${tipo}/${id}` : tipo, {
      metodo: id ? 'PUT' : 'POST', dados,
    });
    // Atualiza a lista com o registro devolvido pela API, já normalizado pelo servidor.
    setItens(atuais => [...atuais.filter(item => item.id !== registro.id), registro]);
    setBusca('');
    setCategoria('');
    setFormulario(null);
    setAviso({ mensagem });
  }

  async function excluir(item) {
    if (!window.confirm(`Excluir ${item.nome ?? item.nomeEmpresa}? Os vínculos deste cadastro serão removidos.`)) return;
    setExcluindo(item.id);
    try {
      const { mensagem } = await api(`${tipo}/${item.id}`, { metodo: 'DELETE' });
      setItens(atuais => atuais.filter(registro => registro.id !== item.id));
      if (formulario?.id === item.id) setFormulario(null);
      setAviso({ mensagem });
    } catch (erro) {
      setAviso({ mensagem: erro.message, erro: true });
    } finally {
      setExcluindo(null);
    }
  }

  const termo = busca.trim().toLocaleLowerCase('pt-BR');
  const categorias = produto ? [...new Set(itens.map(item => item.categoria))].sort((a, b) => a.localeCompare(b, 'pt-BR')) : [];
  const categoriaAtiva = categorias.includes(categoria) ? categoria : '';
  const filtrados = itens.filter(item => {
    const valores = produto
      ? [item.nome, item.codigoBarras, item.categoria]
      : [item.nomeEmpresa, item.cnpj, formatarCnpj(item.cnpj), item.email];
    return (!categoriaAtiva || categoriaAtiva === item.categoria) &&
      valores.some(valor => valor?.toLocaleLowerCase('pt-BR').includes(termo));
  }).sort((a, b) => (a.nome ?? a.nomeEmpresa).localeCompare(b.nome ?? b.nomeEmpresa, 'pt-BR'));

  return (
    <>
      <header className="titulo-pagina">
        <div><h1>{titulo}</h1><p>{produto ? 'Acompanhe a disponibilidade e gerencie seu catálogo.' : 'Gerencie seus fornecedores e encontre os dados de contato.'}</p></div>
        <button type="button" className="botao-novo" disabled={carregando || formulario !== null}
          onClick={() => abrirFormulario({})}><span className="icone icone-adicionar" aria-hidden="true" />
          {produto ? 'Novo produto' : 'Novo fornecedor'}
        </button>
      </header>
      <Aviso {...aviso} />
      {produto && !carregando && (itens.length > 0 || !aviso?.erro) && <dl className="resumo-estoque" aria-label="Resumo do estoque">
        <div><dt>Produtos cadastrados</dt><dd>{numeros.format(itens.length)}</dd><span className="icone icone-produtos" aria-hidden="true" /></div>
        <div><dt>Unidades em estoque</dt><dd>{numeros.format(itens.reduce((soma, item) => soma + BigInt(item.quantidade), 0n))}</dd><span className="icone icone-unidades" aria-hidden="true" /></div>
        <div><dt>Categorias</dt><dd>{numeros.format(categorias.length)}</dd><span className="icone icone-categorias" aria-hidden="true" /></div>
      </dl>}
      {formulario !== null && <Formulario key={formulario.id ?? 'novo'} tipo={tipo}
        registro={formulario.id ? formulario : null} salvar={salvar} fechar={() => setFormulario(null)} />}
      <section className="painel painel-lista" aria-labelledby="titulo-lista">
        <div className="ferramentas">
          <h2 id="titulo-lista">{produto ? 'Catálogo de produtos' : 'Fornecedores cadastrados'}</h2>
          <div className="filtros">
            <label className="busca">
              <span className="icone icone-busca" aria-hidden="true" />
              <input type="search" aria-label={`Buscar ${titulo.toLowerCase()}`} value={busca}
                placeholder={produto ? 'Buscar produto' : 'Empresa, CNPJ ou e-mail'}
                onChange={evento => setBusca(evento.target.value)} />
            </label>
            {produto && <select aria-label="Filtrar por categoria" value={categoriaAtiva}
              onChange={evento => setCategoria(evento.target.value)}>
              <option value="">Todas as categorias</option>
              {categorias.map(opcao => <option key={opcao}>{opcao}</option>)}
            </select>}
          </div>
        </div>
        {carregando ? <Vazio>Carregando {titulo.toLowerCase()}…</Vazio> : filtrados.length === 0
          ? <Vazio>{termo || categoriaAtiva ? 'Nenhum resultado para os filtros selecionados.' : `Nenhum ${nome} cadastrado.`}</Vazio>
          : <Tabela adaptavel rotulo={titulo} colunas={produto ? ['Produto', 'Categoria', 'Em estoque', 'Preço', 'Ações']
            : ['Empresa', 'CNPJ', 'Contato', 'Ações']}>
            {filtrados.map(item => <tr key={item.id} role="row">
              {produto ? <>
                <td role="cell" className="registro-principal">
                  <div className="produto-celula">
                    {item.imagem ? <img className="produto-miniatura" src={item.imagem} alt="" loading="lazy" />
                      : <span className="produto-miniatura produto-sem-foto"><span className="icone icone-produtos" aria-hidden="true" /></span>}
                    <div><strong>{item.nome}</strong><small>{item.codigoBarras || 'Sem código de barras'}</small></div>
                  </div>
                </td>
                <td role="cell" data-coluna="Categoria"><span className="categoria">{item.categoria}</span></td>
                <td role="cell" data-coluna="Em estoque"><span className={item.quantidade ? 'quantidade' : 'quantidade zerada'}>{numeros.format(item.quantidade)} un.</span></td>
                <td role="cell" data-coluna="Preço" className="valor">{formatarPreco(item.precoCentavos)}</td>
              </> : <>
                <td role="cell" className="registro-principal"><strong>{item.nomeEmpresa}</strong><small>{item.endereco}</small></td>
                <td role="cell" data-coluna="CNPJ" className="valor">{formatarCnpj(item.cnpj)}</td>
                <td role="cell" data-coluna="Contato"><div><strong>{item.contatoPrincipal}</strong><small>{item.email} · {item.telefone}</small></div></td>
              </>}
              <td role="cell" className="registro-acoes"><div className="acoes">
                <button type="button" className="texto" disabled={Boolean(formulario)} onClick={() => abrirFormulario(item)}>Editar</button>
                <button type="button" className="texto" onClick={() => abrirVinculos(tipo, item.id)}>{produto ? 'Fornecedores' : 'Produtos'}</button>
                <button type="button" className="texto perigo" disabled={excluindo !== null}
                  onClick={() => excluir(item)}>{excluindo === item.id ? 'Excluindo…' : 'Excluir'}</button>
              </div></td>
            </tr>)}
          </Tabela>}
        {!carregando && itens.length > 0 && <div className="lista-rodape" aria-live="polite">
          {numeros.format(filtrados.length)} de {numeros.format(itens.length)} {titulo.toLowerCase()}
        </div>}
      </section>
    </>
  );
}

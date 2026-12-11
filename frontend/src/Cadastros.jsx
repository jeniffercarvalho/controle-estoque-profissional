import React, { useEffect, useState } from 'react';
import { api, formatarCnpj, formatarPreco } from './api.js';
import { Aviso, Tabela, Vazio } from './componentes.jsx';
import { Formulario } from './formularios.jsx';

export function Cadastros({ tipo, abrirVinculos }) {
  const produto = tipo === 'produtos';
  const nome = produto ? 'produto' : 'fornecedor';
  const titulo = produto ? 'Produtos' : 'Fornecedores';
  const [itens, setItens] = useState([]);
  const [busca, setBusca] = useState('');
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
  const filtrados = itens.filter(item => {
    const valores = produto
      ? [item.nome, item.codigoBarras, item.categoria]
      : [item.nomeEmpresa, item.cnpj, formatarCnpj(item.cnpj), item.email];
    return valores.some(valor => valor?.toLocaleLowerCase('pt-BR').includes(termo));
  }).sort((a, b) => (a.nome ?? a.nomeEmpresa).localeCompare(b.nome ?? b.nomeEmpresa, 'pt-BR'));

  return (
    <>
      <header className="titulo-pagina">
        <div><h1>{titulo}</h1><p>{produto ? 'Gerencie os produtos e as quantidades do estoque.' : 'Gerencie as empresas e seus dados de contato.'}</p></div>
        <button type="button" disabled={carregando || formulario !== null} onClick={() => abrirFormulario({})}>+ {produto ? 'Novo produto' : 'Novo fornecedor'}</button>
      </header>
      <Aviso {...aviso} />
      {formulario !== null && <Formulario key={formulario.id ?? 'novo'} tipo={tipo}
        registro={formulario.id ? formulario : null} salvar={salvar} fechar={() => setFormulario(null)} />}
      <section className="painel" aria-labelledby="titulo-lista">
        <div className="ferramentas">
          <h2 id="titulo-lista">{titulo} cadastrados <span className="contador">{itens.length}</span></h2>
          <label className="busca"><span>Buscar</span><input type="search" value={busca}
            placeholder={produto ? 'Nome, categoria ou código' : 'Empresa, CNPJ ou e-mail'}
            onChange={evento => setBusca(evento.target.value)} /></label>
        </div>
        {carregando ? <Vazio>Carregando {titulo.toLowerCase()}…</Vazio> : filtrados.length === 0
          ? <Vazio>{termo ? 'Nenhum resultado para esta busca.' : `Nenhum ${nome} cadastrado.`}</Vazio>
          : <Tabela rotulo={titulo} colunas={produto ? ['Produto', 'Categoria', 'Em estoque', 'Preço', 'Ações']
            : ['Empresa', 'CNPJ', 'Contato', 'Ações']}>
            {filtrados.map(item => <tr key={item.id}>
              {produto ? <>
                <td>
                  <div className="produto-celula">
                    {item.imagem && <img className="produto-miniatura" src={item.imagem} alt="" loading="lazy" />}
                    <div><strong>{item.nome}</strong><small>{item.codigoBarras || 'Sem código de barras'}</small></div>
                  </div>
                </td>
                <td>{item.categoria}</td><td><span className="quantidade">{item.quantidade}</span></td>
                <td>{formatarPreco(item.precoCentavos)}</td>
              </> : <>
                <td><strong>{item.nomeEmpresa}</strong><small>{item.endereco}</small></td>
                <td>{formatarCnpj(item.cnpj)}</td>
                <td><strong>{item.contatoPrincipal}</strong><small>{item.email} · {item.telefone}</small></td>
              </>}
              <td><div className="acoes">
                <button type="button" className="texto" disabled={Boolean(formulario)} onClick={() => abrirFormulario(item)}>Editar</button>
                <button type="button" className="texto" onClick={() => abrirVinculos(tipo, item.id)}>{produto ? 'Fornecedores' : 'Produtos'}</button>
                <button type="button" className="texto perigo" disabled={excluindo !== null}
                  onClick={() => excluir(item)}>{excluindo === item.id ? 'Excluindo…' : 'Excluir'}</button>
              </div></td>
            </tr>)}
          </Tabela>}
      </section>
    </>
  );
}

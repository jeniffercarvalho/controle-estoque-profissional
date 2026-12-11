import React, { useEffect, useState } from 'react';
import { api, formatarCnpj } from './api.js';
import { Aviso, Campo, Tabela, Vazio } from './componentes.jsx';

function useConsulta(caminho, versao = 0) {
  const [resultado, setResultado] = useState({ caminho: '', versao: -1 });
  useEffect(() => {
    if (!caminho) return;
    const controle = new AbortController();
    api(caminho, { sinal: controle.signal })
      .then(dados => setResultado({ caminho, versao, dados }))
      .catch(erro => {
        if (!controle.signal.aborted) setResultado({ caminho, versao, erro: erro.message });
      });
    // Cancela consultas antigas quando o usuário troca de produto ou fornecedor.
    return () => controle.abort();
  }, [caminho, versao]);
  const atual = resultado.caminho === caminho && resultado.versao === versao;
  return atual ? resultado : { carregando: Boolean(caminho) };
}

export function Associacoes({ selecaoInicial }) {
  const [produtoId, setProdutoId] = useState(selecaoInicial?.tipo === 'produtos' ? String(selecaoInicial.id) : '');
  const [consultaFornecedor, setConsultaFornecedor] = useState(selecaoInicial?.tipo === 'fornecedores' ? String(selecaoInicial.id) : '');
  const [fornecedorId, setFornecedorId] = useState('');
  const [versao, setVersao] = useState(0);
  const [aviso, setAviso] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const produtos = useConsulta('produtos');
  const fornecedores = useConsulta('fornecedores');
  const produto = produtos.dados?.find(item => String(item.id) === produtoId);
  const rota = produto ? `produtos/${produto.id}/fornecedores` : '';
  const vinculados = useConsulta(rota, versao);
  const produtosDoFornecedor = useConsulta(consultaFornecedor ? `fornecedores/${consultaFornecedor}/produtos` : '', versao);

  async function alterarVinculo(removerId) {
    setAviso(null);
    setOcupado(true);
    try {
      const resposta = removerId
        ? await api(`${rota}/${removerId}`, { metodo: 'DELETE' })
        : await api(rota, { metodo: 'POST', dados: { fornecedorId: Number(fornecedorId) } });
      setVersao(atual => atual + 1);
      if (!removerId) setFornecedorId('');
      setAviso({ mensagem: resposta.mensagem });
    } catch (erro) {
      setAviso({ mensagem: erro.message, erro: true });
    } finally {
      setOcupado(false);
    }
  }

  return (
    <>
      <header className="titulo-pagina">
        <div><h1>Associações</h1><p>Vincule fornecedores aos produtos e consulte as relações de compra.</p></div>
      </header>
      <Aviso mensagem={produtos.erro || fornecedores.erro} erro />
      <div className="paineis-associacoes">
        <section className="painel" aria-labelledby="titulo-vinculos">
          <h2 id="titulo-vinculos">Fornecedores por produto</h2>
          <div className="selecao"><Campo nome="produto-vinculo" titulo="Produto">
            <select id="produto-vinculo" value={produtoId} disabled={ocupado || !produtos.dados?.length} onChange={evento => {
              setProdutoId(evento.target.value);
              setFornecedorId('');
              setAviso(null);
            }}>
              <option value="">{produtos.carregando ? 'Carregando…' : 'Selecione um produto'}</option>
              {produtos.dados?.map(item => <option key={item.id} value={item.id}>{item.nome}</option>)}
            </select>
          </Campo></div>
          {!produto && <Vazio>{produtos.dados?.length === 0 ? 'Cadastre um produto para adicionar vínculos.' : 'Escolha um produto para ver seus fornecedores.'}</Vazio>}
          {produto && <>
            <div className="detalhes">
              {produto.imagem && <img src={produto.imagem} alt={produto.nome} />}
              <div><strong>{produto.nome}</strong><small>{produto.codigoBarras || 'Sem código de barras'}</small><p>{produto.descricao}</p></div>
            </div>
            <form className="linha-formulario" onSubmit={evento => {
              evento.preventDefault();
              if (fornecedorId) void alterarVinculo();
            }}>
              <div className="selecao"><Campo nome="fornecedor-vinculo" titulo="Fornecedor">
                <select id="fornecedor-vinculo" value={fornecedorId} required disabled={ocupado || !fornecedores.dados?.length}
                  onChange={evento => setFornecedorId(evento.target.value)}>
                  <option value="">{fornecedores.dados?.length === 0 ? 'Nenhum fornecedor cadastrado' : 'Selecione um fornecedor'}</option>
                  {fornecedores.dados?.map(item => <option key={item.id} value={item.id}>{item.nomeEmpresa} · {formatarCnpj(item.cnpj)}</option>)}
                </select>
              </Campo></div>
              <button type="submit" disabled={ocupado || !fornecedorId}>Associar Fornecedor</button>
            </form>
            <Aviso {...aviso} />
            <Aviso mensagem={vinculados.erro} erro />
            {vinculados.carregando && <Vazio>Consultando fornecedores…</Vazio>}
            {vinculados.dados?.length === 0 && <Vazio>Nenhum fornecedor associado a este produto.</Vazio>}
            {vinculados.dados?.length > 0 && <Tabela rotulo="Fornecedores associados" colunas={['Fornecedor', 'CNPJ', 'Ação']}>
              {vinculados.dados.map(item => <tr key={item.id}>
                <td>{item.nomeEmpresa}</td><td>{formatarCnpj(item.cnpj)}</td>
                <td><button type="button" className="texto perigo" disabled={ocupado} onClick={() => alterarVinculo(item.id)}>Desassociar</button></td>
              </tr>)}
            </Tabela>}
          </>}
        </section>
        <section className="painel" aria-labelledby="titulo-consulta">
          <h2 id="titulo-consulta">Produtos por fornecedor</h2>
          <div className="selecao"><Campo nome="fornecedor-consulta" titulo="Consultar fornecedor">
            <select id="fornecedor-consulta" value={consultaFornecedor} disabled={!fornecedores.dados?.length}
              onChange={evento => setConsultaFornecedor(evento.target.value)}>
              <option value="">Selecione um fornecedor</option>
              {fornecedores.dados?.map(item => <option key={item.id} value={item.id}>{item.nomeEmpresa}</option>)}
            </select>
          </Campo></div>
          <Aviso mensagem={produtosDoFornecedor.erro} erro />
          {produtosDoFornecedor.carregando && <Vazio>Consultando produtos…</Vazio>}
          {produtosDoFornecedor.dados?.length === 0 && <Vazio>Nenhum produto associado a este fornecedor.</Vazio>}
          {produtosDoFornecedor.dados?.length > 0 && <Tabela rotulo="Produtos do fornecedor" colunas={['Produto', 'Código de barras', 'Em estoque']}>
            {produtosDoFornecedor.dados.map(item => <tr key={item.id}>
              <td>{item.nome}</td><td>{item.codigoBarras || '—'}</td><td>{item.quantidade}</td>
            </tr>)}
          </Tabela>}
        </section>
      </div>
    </>
  );
}

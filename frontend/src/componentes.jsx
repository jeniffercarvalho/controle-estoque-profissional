import React from 'react';

export function Aviso({ mensagem, erro = false }) {
  if (!mensagem) return null;
  return <p className={erro ? 'aviso erro' : 'aviso'} role={erro ? 'alert' : 'status'}>{mensagem}</p>;
}

export function Campo({ nome, titulo, erro, largo = false, children }) {
  return (
    <div className={largo ? 'campo largo' : 'campo'}>
      <label htmlFor={nome}>{titulo}</label>
      {children}
      {erro && <span id={`${nome}-erro`} className="erro-campo">{erro}</span>}
    </div>
  );
}

export function Tabela({ rotulo, colunas, adaptavel = false, children }) {
  return (
    <div className={adaptavel ? 'rolagem rolagem-adaptavel' : 'rolagem'} tabIndex="0" role="region" aria-label={rotulo}>
      <table aria-label={rotulo} role="table">
        <thead role="rowgroup"><tr role="row">{colunas.map(coluna => <th key={coluna} scope="col" role="columnheader">{coluna}</th>)}</tr></thead>
        <tbody role="rowgroup">{children}</tbody>
      </table>
    </div>
  );
}

export function Vazio({ children }) {
  return <p className="vazio">{children}</p>;
}

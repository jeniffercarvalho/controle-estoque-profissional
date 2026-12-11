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

export function Tabela({ rotulo, colunas, children }) {
  return (
    <div className="rolagem" tabIndex="0" role="region" aria-label={rotulo}>
      <table aria-label={rotulo}>
        <thead><tr>{colunas.map(coluna => <th key={coluna} scope="col">{coluna}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function Vazio({ children }) {
  return <p className="vazio">{children}</p>;
}

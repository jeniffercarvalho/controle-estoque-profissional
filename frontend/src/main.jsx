import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Cadastros } from './Cadastros.jsx';
import { Associacoes } from './Associacoes.jsx';
import './estilo.css';

const paginas = { produtos: 'Produtos', fornecedores: 'Fornecedores', associacoes: 'Associações' };

function lerNavegacao() {
  const [nome, consulta] = window.location.hash.slice(1).split('?');
  const pagina = Object.hasOwn(paginas, nome) ? nome : 'produtos';
  const parametros = new URLSearchParams(consulta);
  for (const tipo of ['produtos', 'fornecedores']) {
    const id = Number(parametros.get(tipo));
    if (pagina === 'associacoes' && Number.isSafeInteger(id) && id > 0) return { pagina, tipo, id };
  }
  return { pagina };
}

function App() {
  const [navegacao, setNavegacao] = useState(lerNavegacao);
  useEffect(() => {
    const mudarPagina = () => setNavegacao(lerNavegacao());
    window.addEventListener('hashchange', mudarPagina);
    return () => window.removeEventListener('hashchange', mudarPagina);
  }, []);

  return (
    <div className="app">
      <aside className="lateral">
        <a href="#produtos" className="marca"><span className="marca-icone" aria-hidden="true" />Controle de estoque</a>
        <nav aria-label="Navegação principal">
          {Object.entries(paginas).map(([pagina, titulo]) => <a key={pagina} href={`#${pagina}`}
            aria-current={pagina === navegacao.pagina ? 'page' : undefined}>
            <span className={`icone icone-${pagina}`} aria-hidden="true" />{titulo}
          </a>)}
        </nav>
      </aside>
      <main>
        {navegacao.pagina === 'associacoes'
          ? <Associacoes key={`${navegacao.tipo}-${navegacao.id}`} selecaoInicial={navegacao} />
          : <Cadastros key={navegacao.pagina} tipo={navegacao.pagina}
            abrirVinculos={(tipo, id) => { window.location.hash = `associacoes?${tipo}=${id}`; }} />}
      </main>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);

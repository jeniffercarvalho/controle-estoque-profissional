# PROJETO DE FACULDADES

[FACULDADE GRAN](https://faculdade.grancursosonline.com.br/)  
Projeto Disciplina Projeto Integrador

## Controle de estoque

Projeto acadêmico de controle de estoque para praticar a integração entre uma interface web, uma API e um banco de dados.

O sistema permite cadastrar, consultar, editar e excluir produtos e fornecedores. A tela de associações mostra os fornecedores de um produto e os produtos de um fornecedor, com opções para adicionar e remover vínculos.

O sistema usa Node.js, React, Vite e SQLite.

## Como rodar

Com o Node.js 24 ou superior instalado, clone o repositório ou extraia o ZIP. Abra no VS Code a pasta que contém o `package.json` e execute os comandos abaixo no terminal.

```sh
npm ci
npm start
```

Abra [localhost:3000](http://localhost:3000/). Os registros são salvos no SQLite. O banco começa vazio quando você clona o repositório, e o ZIP de demonstração já vem com três produtos.

## Como testar

1. Cadastre um produto e um fornecedor.
2. Abra **Associações**, selecione os dois e clique em **Associar Fornecedor**.
3. Confira o vínculo em **Produtos por fornecedor** e teste **Desassociar**.

Para testar a API local, importe `insomnia/controle-estoque.json` no Insomnia. Use os IDs dos registros que você cadastrou nas variáveis da coleção.

[Versão publicada na Vercel](https://controle-estoque-profissional.vercel.app/) — requer uma conta com acesso na Vercel.


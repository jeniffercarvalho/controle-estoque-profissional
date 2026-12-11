# Controle de estoque

[FACULDADE GRAN](https://faculdade.grancursosonline.com.br/)  
Projeto da disciplina Projeto Integrador

O sistema permite cadastrar produtos e fornecedores, editar ou excluir cadastros e consultar os vínculos entre eles. Um produto pode ter vários fornecedores, e um fornecedor pode atender vários produtos.

## Como executar

Instale o Node.js 24 ou superior. Abra no VS Code a pasta que contém o arquivo `package.json` e rode no terminal:

```sh
npm ci
npm start
```

Abra [localhost:3000](http://localhost:3000/) no navegador. Na primeira execução, o servidor cria o banco SQLite em `dados/estoque.sqlite`. O banco começa vazio e guarda os dados entre reinicializações. Use `npm run api` para iniciar só a API ou servir uma interface que já foi compilada. Encerre o servidor com **Ctrl+C**.

## O que testar na interface

1. Em **Produtos**, cadastre um produto com nome, descrição e categoria. O código de barras é opcional e precisa ser único quando preenchido. O campo de preço, citado no roteiro da implementação, também é opcional. A quantidade começa em zero.
2. Em **Fornecedores**, cadastre uma empresa. Os seis campos são obrigatórios. Este projeto usa o CNPJ numérico do protótipo e valida seus dígitos verificadores. Para experimentar com o exemplo da coleção, use `12.345.678/0001-95`.
3. Em **Associações**, selecione o produto e o fornecedor e clique em **Associar Fornecedor**. Confira o vínculo também em **Produtos por fornecedor**. Tente repetir a associação e confira a mensagem de erro. Use **Desassociar** para remover o vínculo.
4. Volte aos cadastros para testar **Editar** e **Excluir**. A exclusão de um cadastro remove os vínculos correspondentes e preserva os demais cadastros.

## API REST e Insomnia

Importe `insomnia/controle-estoque.json` no Insomnia. A coleção aponta para `http://localhost:3000` e usa os IDs `1` como exemplo. Confira os IDs retornados pelos cadastros e ajuste as variáveis `produto_id` e `fornecedor_id` se necessário.

| Método | Rota | Operação |
| --- | --- | --- |
| GET, POST | `/api/produtos` | Listar ou cadastrar produtos |
| GET, PUT, DELETE | `/api/produtos/:id` | Consultar, atualizar ou excluir um produto |
| GET, POST | `/api/fornecedores` | Listar ou cadastrar fornecedores |
| GET, PUT, DELETE | `/api/fornecedores/:id` | Consultar, atualizar ou excluir um fornecedor |
| GET, POST | `/api/produtos/:id/fornecedores` | Listar ou associar fornecedores a um produto |
| DELETE | `/api/produtos/:id/fornecedores/:fornecedorId` | Remover uma associação |
| GET | `/api/fornecedores/:id/produtos` | Listar os produtos de um fornecedor |

Em `POST` e `PUT`, envie um objeto JSON com `Content-Type: application/json`. Em `PUT`, envie o cadastro completo. Os campos de preço são enviados em centavos inteiros para preservar os valores monetários. Para associar um fornecedor, envie `{"fornecedorId": 1}`.

Criações retornam `201 Created`. Consultas, alterações e exclusões bem-sucedidas retornam `200 OK`. Campos inválidos retornam `400 Bad Request`, registros ausentes retornam `404 Not Found` e duplicidades retornam `409 Conflict`.

## Organização dos arquivos

| Arquivo ou pasta | Responsabilidade |
| --- | --- |
| `app.js` | Inicia o servidor HTTP e serve a interface compilada |
| `backend/banco.js` | Abre o SQLite e define tabelas, índices e vínculos |
| `backend/controladores/` | Executa as operações de produtos, fornecedores e associações |
| `backend/rotas.js` | Encaminha as requisições da API e define os status HTTP |
| `backend/validacao.js` | Valida os dados antes de gravá-los |
| `frontend/src/` | Contém as telas em React, os formulários e a comunicação com a API |
| `insomnia/` | Contém as requisições de exemplo para testar a API |

O backend usa o servidor HTTP e o SQLite integrados ao Node.js. A interface usa React com Vite para gerar os arquivos estáticos. [Documentação do React sobre Vite](https://react.dev/learn/build-a-react-app-from-scratch)

## Repositório existente

Para manter o histórico do projeto, clone seu repositório existente e copie para ele o conteúdo desta pasta, incluindo o arquivo `.gitignore`. Execute `npm ci` e `npm start` para conferir o projeto. Depois de revisar os arquivos no VS Code, faça o commit na branch que você usa no repositório. Dependências, arquivos compilados e dados locais são ignorados pelo Git.

## Publicação na Vercel

A Vercel serve a interface compilada e executa a API em uma função. Conecte um Vercel Blob privado ao projeto para a função salvar o SQLite em armazenamento persistente. Com a conexão via OIDC, a Vercel define `BLOB_STORE_ID`. Use um armazenamento separado para testes e outro para produção se ambos os ambientes forem usados com dados próprios.

A cada consulta, a função lê o arquivo SQLite. A cada alteração, grava a nova versão usando o ETag para detectar gravações simultâneas. Esse formato é destinado à demonstração acadêmica, com limite de 32 MiB para o banco. A execução local continua usando `dados/estoque.sqlite`.

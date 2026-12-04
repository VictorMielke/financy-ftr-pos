# Financy — instruções e checklist

Fonte integral: [docs/INSTRUCOES_ORIGINAIS.md](docs/INSTRUCOES_ORIGINAIS.md).
Layout: [Financy no Figma](https://www.figma.com/design/8etqaLQGNy3D0mNGWiZnuU/Financy--Community-).

Cada item só será marcado após implementação e validação. Os testes e suas evidências serão registrados em `docs/VALIDACAO.md`.

## Regras de execução

- Desenvolver em `financy-ftr-pos`, separando `backend/` e `frontend/`.
- Preservar o escopo obrigatório; não implementar extras de avatar ou funcionalidades sem requisito.
- Começar pelos tokens, fontes e componentes do Style Guide do Figma.
- Todas as leituras e mutações de transações/categorias devem usar o usuário autenticado no servidor; não confiar em IDs de usuário vindos do cliente.
- Valores monetários persistidos em centavos inteiros; datas de transação tratadas como datas civis.
- Versionar migrações, lockfile, exemplos de ambiente e instruções para execução local.
- Nunca versionar segredos, bancos locais, credenciais ou dependências instaladas.
- Fazer commits por etapas funcionais e publicar no repositório público solicitado.

## Back-end

- [ ] Cadastro e login.
- [ ] Isolamento de transações e categorias por usuário, inclusive nas relações e mutações.
- [ ] Criar transação.
- [ ] Deletar transação.
- [ ] Editar transação.
- [ ] Listar todas as transações.
- [ ] Criar categoria.
- [ ] Deletar categoria.
- [ ] Editar categoria.
- [ ] Listar todas as categorias.
- [ ] TypeScript, GraphQL, Prisma e SQLite.
- [ ] CORS habilitado.
- [ ] `.env.example` com `JWT_SECRET`, `DATABASE_URL` e todas as demais variáveis utilizadas.

## Front-end

- [ ] Cadastro e login.
- [ ] Mostrar/gerenciar apenas registros do usuário autenticado.
- [ ] Criar transação.
- [ ] Deletar transação.
- [ ] Editar transação.
- [ ] Listar todas as transações.
- [ ] Criar categoria.
- [ ] Deletar categoria.
- [ ] Editar categoria.
- [ ] Listar todas as categorias.
- [ ] React e TypeScript, Vite sem framework e integração GraphQL real.
- [ ] `.env.example` com `VITE_BACKEND_URL` e todas as demais variáveis utilizadas.
- [ ] Página `/`: login deslogado e dashboard autenticado.
- [ ] Seis páginas do Figma: login, cadastro, dashboard, transações, categorias e perfil.
- [ ] Dois formulários Dialog: transação e categoria, reutilizados para edição.
- [ ] Layout baseado no Style Guide e nas telas do Figma, com assets locais.
- [ ] Busca, filtros, paginação, estados de carregamento, vazio e erro.
- [ ] Navegação responsiva e formulários acessíveis.

## Entrega e comprovação

- [ ] Migrações SQLite e execução local documentadas.
- [ ] Verificação de tipos e build de produção.
- [ ] Testes da API: autenticação, CRUD, validação, isolamento entre duas contas e persistência.
- [ ] Testes de navegador dos fluxos principais e comparação visual com o Figma.
- [ ] Repositório público no GitHub com `backend/` e `frontend/`.
- [ ] Commits por etapa funcional enviados ao GitHub.
- [ ] Documentação final e checklist atualizados com evidências reais.
- [ ] Envio do link na plataforma acadêmica — ação do usuário, sem acesso à plataforma nesta sessão.

## Decisões de escopo

A referência tem seis páginas, sem tela de recuperação de senha. O link visual de recuperação será acompanhado de explicação honesta, sem simular envio de e-mail. Upload de avatar é opcional e não faz parte desta entrega.
A remoção de uma categoria preservará as transações, exibidas como “Sem categoria”.

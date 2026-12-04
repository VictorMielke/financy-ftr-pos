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

- [x] Cadastro e login.
- [x] Isolamento de transações e categorias por usuário, inclusive nas relações e mutações.
- [x] Criar transação.
- [x] Deletar transação.
- [x] Editar transação.
- [x] Listar todas as transações.
- [x] Criar categoria.
- [x] Deletar categoria.
- [x] Editar categoria.
- [x] Listar todas as categorias.
- [x] TypeScript, GraphQL, Prisma e SQLite.
- [x] CORS habilitado.
- [x] `.env.example` com `JWT_SECRET`, `DATABASE_URL` e todas as demais variáveis utilizadas.

## Front-end

- [x] Cadastro e login.
- [x] Mostrar/gerenciar apenas registros do usuário autenticado.
- [x] Criar transação.
- [x] Deletar transação.
- [x] Editar transação.
- [x] Listar todas as transações.
- [x] Criar categoria.
- [x] Deletar categoria.
- [x] Editar categoria.
- [x] Listar todas as categorias.
- [x] React e TypeScript, Vite sem framework e integração GraphQL real.
- [x] `.env.example` com `VITE_BACKEND_URL` e todas as demais variáveis utilizadas.
- [x] Página `/`: login deslogado e dashboard autenticado.
- [x] Seis páginas do Figma: login, cadastro, dashboard, transações, categorias e perfil.
- [x] Dois formulários Dialog: transação e categoria, reutilizados para edição.
- [x] Layout baseado no Style Guide e nas telas do Figma, com assets locais.
- [x] Busca, filtros, paginação, estados de carregamento, vazio e erro.
- [x] Navegação responsiva e formulários acessíveis.

## Entrega e comprovação

- [x] Migrações SQLite e execução local documentadas.
- [x] Verificação de tipos e build de produção.
- [x] Testes da API: autenticação, CRUD, validação, isolamento entre duas contas e persistência.
- [x] Testes de navegador dos fluxos principais e comparação visual com o Figma.
- [x] Repositório público no GitHub com `backend/` e `frontend/`.
- [x] Commits por etapa funcional enviados ao GitHub.
- [x] Documentação final e checklist atualizados com evidências reais.

### Ação externa do responsável pela entrega

- [ ] Enviar o link na plataforma acadêmica. Esta sessão não tem acesso à plataforma; o sistema e o repositório estão prontos para envio.

## Decisões de escopo

A referência tem seis páginas, sem tela de recuperação de senha. O link visual de recuperação apresenta uma explicação de indisponibilidade, sem simular envio de e-mail. Upload de avatar é opcional e não faz parte desta entrega.
A remoção de uma categoria preserva as transações, exibidas como “Sem categoria”.

## Evidências

- `npm run check`: tipos dos dois projetos, 16 testes de API e dois builds aprovados.
- `npm run test:e2e`: três cenários completos de navegador aprovados; seis páginas, dois diálogos, CRUD, filtros, paginação, isolamento, valores monetários e geometria do Figma.
- `npm audit`: nenhuma vulnerabilidade conhecida na árvore instalada na data da validação.
- Capturas reais em `docs/screenshots/`; detalhes em [docs/VALIDACAO.md](docs/VALIDACAO.md).
- Repositório público: https://github.com/VictorMielke/financy-ftr-pos.

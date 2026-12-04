# Validação da entrega

Validação local em 04/12/2026, com Node.js 24, npm, SQLite e Chromium. Os resultados abaixo descrevem verificações executadas, sem pressupor ausência de todos os defeitos possíveis.

## Resultados

| Verificação | Resultado |
| --- | --- |
| `npm run typecheck` | TypeScript do backend e frontend aprovado |
| `npm test` | 16 testes de integração aprovados |
| `npm run build` | API compilada e frontend Vite compilado |
| `npm run test:e2e` | 3 cenários completos aprovados |
| `npm audit` | 0 vulnerabilidades conhecidas na árvore instalada |
| `git diff --check` | Sem problemas de whitespace |
| Assets | 83 SVGs locais não vazios; imagens visíveis com carregamento e dimensões conferidos |
| GitHub | Repositório público com commits por etapa |
| Instalação limpa | Clone independente, `npm ci`, `npm run setup` e `npm run check` aprovados |
| Builds em execução | API compilada com `/health` e autenticação respondendo; cinco rotas HTTP do frontend compilado respondendo 200 |
| Checks no GitHub Actions | Instalação, setup, tipos, 16 testes da API, builds e 3 cenários de navegador aprovados no [run 47365553748](https://github.com/VictorMielke/financy-ftr-pos/actions/runs/47365553748) |

## API com banco real

Arquivo: `backend/tests/api.test.ts`. Cada execução cria um SQLite temporário, aplica as migrações versionadas e acessa a aplicação GraphQL com requisições reais pelo handler HTTP, sem mocks de banco.

1. Autenticação obrigatória em todas as consultas privadas.
2. Autenticação obrigatória em todas as mutações privadas.
3. Cadastro de duas contas; senha armazenada como hash e ausente do schema público.
4. Cadastro inválido, e-mail duplicado, senha incorreta e login válido.
5. JWT adulterado e JWT expirado rejeitados.
6. Criação, listagem e edição de categorias; unicidade de título por usuário.
7. Edição e exclusão de categoria de outra conta bloqueadas.
8. Criação, listagem e edição de transações, preservando centavos e data civil.
9. Edição/exclusão de transação e associação a categoria de outra conta bloqueadas.
10. Valores zero/negativos, datas inexistentes e ícones inválidos rejeitados.
11. Filtros e paginação cobrindo todos os registros, sem repetição entre páginas.
12. Saldo, resumo mensal, estatísticas e meses isolados por usuário.
13. Exclusão de categoria preservando transações; exclusão de transação funcionando.
14. Alteração do nome de perfil, preservando e-mail.
15. Persistência verificada por outra conexão ao mesmo SQLite.
16. Preflight CORS para origem configurada.

## Navegador com API real

Arquivo: `tests/e2e/financy.spec.ts`. O Playwright inicia API e Vite em portas separadas das portas de desenvolvimento e recria somente o SQLite exclusivo de testes.

| Cenário | Verificações |
| --- | --- |
| Fluxo completo | Cadastro, estados vazios, criar/editar categoria, criar/editar transação, persistência após recarga, perfil, logout, segunda conta vazia, retorno à primeira conta e exclusões |
| Erros e controles | Senha incorreta, filtros de tipo e período, busca, paginação, foco inicial e retorno do foco ao fechar diálogo, valor zero rejeitado, `1.000` tratado como mil reais e JWT inválido redirecionando ao login |
| Visual e responsivo | Seis páginas e dois diálogos em desktop, páginas autenticadas e diálogo em celular, ausência de overflow horizontal na página, imagens locais carregadas e dimensões preservadas |

As posições e tamanhos dos blocos principais são comparados numericamente com o Figma, conforme [FIGMA.md](FIGMA.md). As capturas foram inspecionadas visualmente e estão em [screenshots](screenshots/).

## Reproduzir

```bash
npm ci
npm run setup
npm run check
npx playwright install chromium
npm run test:e2e
```

Para inspecionar o relatório do navegador, execute `npx playwright show-report`. O GitHub Actions também executa os checks e disponibiliza o relatório como artefato.

## Limites e decisões

- Dados de teste são criados apenas nos bancos de teste. O banco de desenvolvimento não recebe uma conta compartilhada ou dados de demonstração.
- O Figma usa valores ilustrativos; a aplicação calcula valores reais da conta e do mês atual. A comparação visual verifica a estrutura e os assets, sem fixar os números do mockup.
- A referência só fornece telas desktop. A versão de celular é uma adaptação responsiva da mesma interface.
- O seletor de data é nativo do navegador. Recuperação de senha por e-mail e upload de avatar não fazem parte dos requisitos funcionais obrigatórios implementados.
- Não houve implantação em hospedagem nem envio na plataforma acadêmica. O link do repositório público está pronto para esse envio manual.

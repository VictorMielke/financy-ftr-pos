# Financy

Sistema de finanças pessoais desenvolvido em TypeScript, com API GraphQL, Prisma e SQLite em `backend/`, e React + Vite em `frontend/`.

- [Instruções e checklist](CHECKLIST.md)
- [Enunciado original](docs/INSTRUCOES_ORIGINAIS.md)
- [Referência visual](https://www.figma.com/design/8etqaLQGNy3D0mNGWiZnuU/Financy--Community-)

![Dashboard Financy](docs/screenshots/dashboard-desktop.png)

## Executar localmente

Use Node.js 24 LTS e npm. Com nvm, execute `nvm use`.

```bash
git clone https://github.com/VictorMielke/financy-ftr-pos.git
cd financy-ftr-pos
npm ci
npm run setup
npm run dev
```

Abra **http://localhost:5173** e crie sua conta. A API e o explorador GraphiQL ficam em **http://localhost:4000/graphql**. O banco começa vazio: cada conta cria suas próprias categorias e transações. Não há credenciais padrão nem dados fictícios na aplicação.

`npm run setup` cria os dois arquivos `.env` caso ainda não existam, gera uma chave JWT aleatória local, gera o Prisma Client e aplica as migrações versionadas. É seguro repetir o comando; ele preserva arquivos de ambiente existentes e os dados do banco. O SQLite fica em `backend/prisma/dev.db`, fora do Git.

Se preferir configurar manualmente, copie `backend/.env.example` e `frontend/.env.example` para `.env` em suas respectivas pastas e preencha `JWT_SECRET` com uma chave aleatória de pelo menos 32 caracteres antes de executar `npm run db:generate` e `npm run db:migrate`.

## Verificação

```bash
npm run check
npx playwright install chromium
npm run test:e2e
```

`check` verifica os tipos, executa os testes de integração da API e compila os dois projetos. Os testes de navegador usam Chromium, uma API real e um banco exclusivo de testes (`backend/prisma/e2e.db`), recriado a cada execução. Eles não alteram o banco de desenvolvimento. Em Linux sem dependências do navegador, use `npx playwright install --with-deps chromium`.

- [Evidências e limites da validação](docs/VALIDACAO.md)
- [Contrato da API e regras de dados](docs/API.md)
- [Referências de layout e Style Guide](docs/FIGMA.md)

O workflow do GitHub Actions executa os mesmos checks em pushes e pull requests. Capturas e traces de testes ficam disponíveis como artefatos do workflow.

## Estrutura

```text
backend/
  prisma/             modelos e migrações SQLite
  src/                API GraphQL, autenticação, validação e acesso ao banco
  tests/              integração com banco real
frontend/
  public/assets/figma/ SVGs originais baixados do Figma
  src/pages/          seis páginas React
  src/dialogs.tsx     formulários de transação e categoria
  src/styles.css      tokens e estilos responsivos
tests/e2e/            fluxos reais de navegador e geometria do layout
docs/                 instruções, contrato, checklist e evidências
```

## Páginas e comportamento

| Rota | Comportamento |
| --- | --- |
| `/` | Login sem sessão; dashboard com sessão válida |
| `/cadastro` | Criar conta |
| `/transacoes` | Listar, buscar, filtrar, paginar, criar, editar e excluir transações |
| `/categorias` | Listar, criar, editar e excluir categorias, com ícone e cor |
| `/perfil` | Alterar nome, consultar e-mail e sair da conta |

As seis páginas do design são login, cadastro, dashboard, transações, categorias e perfil. Login e dashboard compartilham `/`, conforme o enunciado. Os dois diálogos de formulário são reutilizados para criação e edição.

O dashboard mostra o saldo de todo o histórico, receitas e despesas do mês atual, cinco transações recentes e até cinco categorias por frequência. O filtro inicial de transações inclui todos os períodos; a paginação permite percorrer todo o histórico. Dados e totais vêm da API, sem números fixos do mockup.

Excluir uma categoria preserva as transações como **Sem categoria**. Os valores são armazenados em centavos inteiros; o formulário aceita `1234,56`, `1.234,56` e `1234.56`. Um ponto com três dígitos, como `1.000`, representa mil reais. As datas são civis (`YYYY-MM-DD`), evitando mudanças de dia por fuso horário.

O checkbox **Lembrar-me** escolhe armazenamento persistente ou apenas da sessão do navegador; o JWT expira em sete dias. Logout e troca de conta limpam o cache da interface. A API valida a sessão e a propriedade dos registros em toda operação protegida.

## Variáveis

| Arquivo | Chave | Uso |
| --- | --- | --- |
| `backend/.env` | `JWT_SECRET` | Assinatura JWT; mínimo de 32 caracteres |
| `backend/.env` | `DATABASE_URL` | SQLite `file:./prisma/dev.db`; caminho relativo a `backend/` |
| `backend/.env` | `PORT` | Porta da API, padrão 4000 |
| `backend/.env` | `CORS_ORIGIN` | Origens permitidas, separadas por vírgula |
| `frontend/.env` | `VITE_BACKEND_URL` | URL completa do endpoint GraphQL |

Após mudar variáveis da interface, reinicie o Vite ou gere um novo build.

## Build e execução compilada

```bash
npm run build
npm run start -w backend
```

Em outro terminal, `npm run preview -w frontend -- --port 5173` serve o build para conferência local. Para hospedar a interface, sirva `frontend/dist` com fallback de rotas para `index.html`, configure a URL da API durante o build e adicione a origem em `CORS_ORIGIN`. A API precisa de Node.js e de um volume persistente para o SQLite. Esta entrega é local, sem implantação em hospedagem.

## Escopo da entrega

Todos os requisitos funcionais obrigatórios estão mapeados no checklist. Upload de avatar é opcional e não foi incluído. Recuperação por e-mail não tem requisito de back-end nem tela no Figma; o link do login informa que ela não está disponível, sem simular envio de mensagens.

O repositório é público. O envio de seu link na plataforma acadêmica deve ser feito pelo responsável pela entrega.

# API GraphQL

Endpoint local: `http://localhost:4000/graphql`. Todas as operações de dados financeiros exigem o cabeçalho `Authorization: Bearer <token>`. Cadastro e login são públicos. O schema completo pode ser consultado no GraphiQL local.

## Autenticação

```graphql
mutation CriarConta($input: RegisterInput!) {
  register(input: $input) {
    token
    user { id name email }
  }
}
```

```json
{
  "input": {
    "name": "Maria Silva",
    "email": "maria@example.com",
    "password": "uma-senha-com-8-ou-mais-caracteres"
  }
}
```

Login usa `login(input: LoginInput!)` com `email` e `password`, retornando o mesmo `AuthPayload`. Senhas são armazenadas como hash bcrypt com custo 12; o schema público nunca expõe esse hash. O JWT tem algoritmo HS256, emissor e audiência específicos e validade de sete dias.

## Operações disponíveis

| Operação | Argumentos | Retorno |
| --- | --- | --- |
| `me` | — | Usuário autenticado |
| `categories` | — | Todas as categorias do usuário, com contagem e total em centavos |
| `transactions` | `filter`, `page`, `pageSize` | Itens, total, página, tamanho e total de páginas |
| `summary` | `month: "YYYY-MM"` | Saldo histórico, receitas/despesas do mês e contagens |
| `transactionMonths` | — | Meses do histórico do usuário |
| `register` | `input: {name,email,password}` | Token e usuário |
| `login` | `input: {email,password}` | Token e usuário |
| `updateProfile` | `name` | Usuário atualizado |
| `createCategory` | `input: CategoryInput!` | Categoria criada |
| `updateCategory` | `id`, `input: CategoryInput!` | Categoria atualizada |
| `deleteCategory` | `id` | `true` |
| `createTransaction` | `input: TransactionInput!` | Transação criada |
| `updateTransaction` | `id`, `input: TransactionInput!` | Transação atualizada |
| `deleteTransaction` | `id` | `true` |

`CategoryInput` tem `title`, `description` opcional, `icon` e `color`. Cores permitidas: `green`, `blue`, `purple`, `pink`, `red`, `orange` e `yellow`. Os 16 ícones são validados em `backend/src/validation.ts` e correspondem ao seletor do Figma. Títulos são únicos por usuário.

`TransactionInput` tem `description`, `amount` em **centavos inteiros positivos**, `date` como data civil válida, `type` (`INCOME` ou `EXPENSE`) e `categoryId` opcional. Por exemplo, R$ 89,50 corresponde a `8950`.

```graphql
mutation CriarTransacao($input: TransactionInput!) {
  createTransaction(input: $input) {
    id description amount date type
    category { id title color icon }
  }
}
```

```json
{
  "input": {
    "description": "Almoço",
    "amount": 8950,
    "date": "2026-12-04",
    "type": "EXPENSE",
    "categoryId": null
  }
}
```

`TransactionFilter` aceita `search`, `type`, `categoryId` e `month`. O valor especial `categoryId: "uncategorized"` filtra transações sem categoria. Ausência de filtro lista todo o histórico. A página começa em 1; `pageSize` vai de 1 a 100, com padrão 10. A ordenação é data, criação e ID, em ordem decrescente.

## Propriedade dos dados

Nenhum input recebe `userId`. A API obtém o usuário do JWT validado e usa seu ID nas consultas e mutações. Associar uma categoria a uma transação também exige propriedade da categoria. IDs de outras contas retornam o mesmo erro de registro inexistente. Relações e estatísticas são filtradas pelo usuário autenticado.

A exclusão de categoria usa a relação SQLite `ON DELETE SET NULL`; nenhuma transação é apagada junto. Datas civis são persistidas como strings ISO validadas. Os somatórios retornam números de centavos e não reais decimais.

## Erros

| `extensions.code` | Significado |
| --- | --- |
| `UNAUTHENTICATED` | Login inválido, token ausente, adulterado ou expirado |
| `BAD_USER_INPUT` | Campos ou paginação inválidos |
| `CONFLICT` | E-mail já cadastrado ou título de categoria duplicado na conta |
| `NOT_FOUND` | Registro inexistente ou pertencente a outra conta |
| `INTERNAL_SERVER_ERROR` | Erro inesperado, com mensagem pública mascarada |

O endpoint `/health` é usado para verificar a disponibilidade HTTP da API.

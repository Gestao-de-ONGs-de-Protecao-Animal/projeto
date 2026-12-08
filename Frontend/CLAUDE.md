# CLAUDE.md

Guia de arquitetura do frontend do catálogo de adoção e apadrinhamento da ONG
Cão Cidadão Chapecó (API em `../Backend`). Leia antes de criar ou alterar telas — as regras abaixo não são sugestões, são o padrão do
projeto.

## Stack

React 19 + TypeScript + Vite 8 · Tailwind v4 · React Router v7
Redux Toolkit (estado de aplicação) · TanStack Query v5 (estado de servidor)
React Hook Form + Yup (formulários) · Axios (transporte)

## Comandos

```bash
yarn dev      # dev server (porta de PORT, padrão 6969)
yarn build    # typecheck do bundler + build de produção
yarn lint     # oxlint
npx tsc --noEmit   # typecheck isolado
```

> Node: o `package.json` pede Node ≥ 20.19. Com versões abaixo disso, use
> `yarn add --ignore-engines` para instalar dependências.

## Estrutura

```
src/
  api/            todo acesso a dados (ver "Regra 1")
    client.ts         instância axios + interceptors + ApiError
    config.ts         VITE_API_URL
    keys.ts           chaves de cache do react-query
    queryClient.ts    QueryClient + toasts globais de mutation
    types.ts          tipos de domínio 
    queries/          hooks de react-query
    utils/handleConfig.ts
  store/          redux: slices auth, layout, toast + persistência
  hooks/          hooks de composição (UseAuth, UsePermissions, UseToast…)
  components/common/  Input, Select, Button, DataTable, RecordForm, Toaster
  components/public/  peças do site público (AnimalCard, CatalogGrid, botões de WhatsApp/compartilhar)
  layouts/        AppShell, Sidebar, PublicLayout, Guards (RequireAuth/RequirePermission)
  pages/          uma pasta por tela: index.tsx (lista) + Form.tsx + schema.ts
  utils/          cn, format (rótulos pt-BR), permissions (bitmap), validation (yup pt-BR),
                  image (compressão no aparelho), whatsapp (links wa.me)
```

Identidade visual (herdada do protótipo Paws & Home): tokens em `src/index.css`
(`bg-primary`, `bg-mint`, `shadow-clay`…), fontes Fredoka/Quicksand e as variantes
de `Button` (`clay`, `butter`, `ink`, `whatsapp`, `soft`). Use `buttonVariants()` para
estilizar `<Link>` como botão. Priorize o celular: alvos de toque ≥ 44px, opções em
botões (`type: "choice"` no `RecordForm`) em vez de texto livre.

Filtros e paginação de listagens ficam na URL via `useListParams`
(`@/hooks/UseListParams`), junto com `useClampPage` para a regra de "voltar à
última página válida".

Convenções: imports por alias `@/…`; pasta em PascalCase com `index.tsx`;
textos de UI em pt-BR.

## Regra 1 — API só através dos helpers de `src/api`

Nenhum componente, página ou hook importa `axios` nem monta URL. Todo request
sai de um helper de domínio, que usa o
`api` de `src/api/client.ts` — único ponto com axios, `Authorization` e
tratamento de erro.

Erros viram `ApiError` com mensagem já em pt-BR (`error.message` pode ir direto
para a tela). 401 encerra a sessão automaticamente.

### Listagem

**As listagens são paginadas pelo servidor.** Aceitam `page`, `pageSize`,
`sortBy` e `sortOrder` na query string e devolvem um envelope — as demais rotas
trabalham com a entidade direta:

```jsonc
{
  "data": [ { "id": "14", "name": "teste", /* … */ } ],
  "meta": { "page": 1, "pageSize": 50, "total": 2, "totalPages": 1,
            "sortBy": "name", "sortOrder": "desc" }
}
```

Se o backend mudar o formato, ajuste só as constantes `COLLECTION`/`item` em
`src/api/<recurso>.ts`. **Não existe camada de mock** — toda tela fala com a API
real; a única configuração é `VITE_API_URL`.

> O Vite lê o `.env` só na inicialização: **reinicie o `yarn dev`** depois de
> mudar qualquer variável.

## Regra 2 — Estado: redux vs. react-query

| Tipo de estado                    | Onde mora                  |
| --------------------------------- | -------------------------- |
| Sessão/usuário/token/papel        | `store/slices/authSlice`   |
| Layout (sidebar, drawer mobile)   | `store/slices/layoutSlice` |
| Notificações                      | `store/slices/toastSlice`  |
| Qualquer dado vindo da API        | react-query (nunca redux)  |

Não use React Context para estado. Consuma a store com `useAppSelector`/`useAppDispatch`
(`@/store/hooks`) e a sessão com `useAuth` (`@/hooks/UseAuth`).

Sessão e preferência de sidebar são persistidas em `localStorage` pelo listener
middleware de `store/persistence.ts` — não escreva no `localStorage` na mão.

## Regra 3 — Mutations são otimistas

Toda escrita assume sucesso: atualiza o cache no `onMutate`, reverte o estado
anterior no `onError` e revalida no `onSettled`. O toast de sucesso vem do
`meta.successMessage` e o de erro da mensagem do `ApiError` — ambos disparados
pelo `mutationCache` global em `src/api/queryClient.ts`, sem código por tela.
Use `meta.silentError` quando a tela já exibir o erro inline (ex.: login).

Na prática você não escreve isso à mão: `createCrudQueries` já entrega
`useList/useDetail/useCreate/useUpdate/useDelete` prontos.

Como a escrita é otimista, o formulário fecha imediatamente após o `mutate()` —
não espere a resposta para navegar.

Leituras (`useQuery`) mostram erro inline na tela; só mutations disparam toast.

### Paginação e listagens que não piscam

A página vem do servidor: `useList({ page, pageSize })` vira uma entrada de
cache por combinação de parâmetros.

Como cada página é uma chave própria, as escritas otimistas percorrem **todas**
as páginas em cache (`setQueriesData` sobre o prefixo `keys.lists()`) e o
rollback restaura o snapshot inteiro. Por isso `keys` tem `lists()` (prefixo,
para filtros) além de `list(params)` (página concreta).

Trocar de página usa `placeholderData: keepPreviousData`, então as linhas
antigas ficam na tela até a próxima chegar. O skeleton só aparece na **primeira
carga**, quando não há nada em cache — é o que o `isLoading` do react-query v5
significa (`isPending && isFetching`).

Consequências que devem ser preservadas em qualquer tela nova:

- revalidação em segundo plano (após create/update/delete) mantém as linhas na
  tela: sem skeleton, sem "carregando", sem lista vazia piscando;
- a linha otimista já conta como dado, então o placeholder não volta;
- o erro da listagem só aparece quando não há nada para mostrar
  (`isError && data.length === 0`) — falha de revalidação não derruba a tela;
- a tela volta para a última página válida quando a atual deixa de existir
  (ex.: remover o único item da última página).

## Regra 4 — Formulários: React Hook Form + Yup em pt-BR

As mensagens padrão já estão traduzidas em `src/utils/validation/index.ts`
(`yup.setLocale`). **Não escreva mensagem de erro campo a campo**: declare a
regra e dê um `.label()` ao campo que a mensagem sai pronta. Mensagem manual só
para regra cruzada (ex.: "máxima deve ser maior que a mínima").

```ts
// pages/<Tela>/schema.ts
import { numberField, percentField, yup } from "@/utils/validation";

export const roomSchema = yup.object({
  name: yup.string().label("Nome da sala").trim().required().max(120),
  tempMin: numberField().label("Temperatura mínima").required().min(-50).max(80),
});
export type RoomFormValues = yup.InferType<typeof roomSchema>;
```

Importe sempre `yup` de `@/utils/validation` (garante o locale carregado).
`numberField()` converte `""` de `<input type="number">` em `undefined`, para
cair em "é obrigatório" em vez de "é inválido".

Na tela, `useForm` + `yupResolver` e o `RecordForm`, que recebe a instância do
form e a lista de campos (`name`, não `value`/`onChange`) e busca as mensagens
no `formState` sozinho:

```tsx
const form = useForm<RoomFormValues>({
  resolver: yupResolver(roomSchema),
  defaultValues: emptyRoomValues,
});

<RecordForm form={form} fields={fields} onSubmit={handleSubmit} … />
```


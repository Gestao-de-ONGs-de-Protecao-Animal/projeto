# Backend — Catálogo de Adoção e Apadrinhamento

API do sistema de gestão de uma ONG de proteção animal (projeto de extensão UFFS — Ciência da Computação).
Atende o painel dos voluntários e as páginas públicas do [Frontend](../Frontend).

**Stack:** Node.js ≥ 20.12 · TypeScript · Express 5 · Prisma 6 · Supabase (PostgreSQL + Storage) · sharp (imagens) · JWT + bcrypt

## Como rodar (Supabase)

1. Crie um projeto no [Supabase](https://supabase.com) (plano gratuito).
2. `cp .env.example .env` e preencha:
   - `DATABASE_URL` e `DIRECT_URL` — *Project Settings › Database › Connection string › ORMs (Prisma)*.
     A primeira usa o pooler de transação (porta 6543, `?pgbouncer=true`); a segunda, o de sessão (porta 5432).
   - `SUPABASE_URL` e `SUPABASE_SECRET_KEY` — *Project Settings › API* (chave **secreta**, `sb_secret_…` ou `service_role`).
   - `JWT_SECRET` — um segredo forte.
3. Rode:

```bash
npm install
npm run db:deploy           # cria as tabelas no Postgres do Supabase
npm run db:seed             # conta da coordenação + configurações + 3 animais de exemplo (fotos vão para o bucket)
npm run dev                 # API em http://localhost:3333
```

O bucket público `animal-photos` é criado automaticamente na primeira execução.
As fotos são servidas direto do CDN do Supabase; a API só grava e apaga.

**Segurança:** o Supabase expõe o schema `public` pela Data API. A migration
`enable_rls` liga o Row Level Security em todas as tabelas sem nenhuma
política, então a chave pública do projeto não lê nem altera nada — todo
acesso passa por esta API (que conecta como dona das tabelas). Não crie
políticas nem use as tabelas pelo `supabase-js` no frontend.

### Desenvolvimento offline (opcional)

Sem `SUPABASE_URL`, a API grava as fotos em `UPLOAD_DIR` e as serve em `/uploads`.
Para o banco, `npm run db:up` sobe um PostgreSQL no Docker; use
`postgresql://ong:ong@localhost:5432/ong?schema=public` em `DATABASE_URL` e `DIRECT_URL`
e rode `npm run db:migrate`.

Login inicial: `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` do `.env`
(definidos em `SEED_ADMIN_EMAIL` e `SEED_ADMIN_PASSWORD`, sem valor padrão seguro: escolha uma senha forte e **troque-a no primeiro acesso**, em *Minha conta*).

| Script | O que faz |
| --- | --- |
| `npm run dev` | servidor com recarga automática |
| `npm run build` / `npm start` | compila para `dist/` e roda em produção |
| `npm run typecheck` | checagem de tipos |
| `npm run db:deploy` | aplica migrations em produção |
| `npm run db:studio` | navegador visual do banco |

## Estrutura

```
prisma/
  schema.prisma       modelo de dados (Animal, Photo, StatusChange, Vaccine, User, Setting, Event)
  seed.ts             dados iniciais
src/
  config/env.ts       variáveis de ambiente
  lib/                prisma, erros HTTP, paginação, permissões (bitmap), imagens, validação (zod pt-BR)
  middleware/         autenticação/permissão e tratamento de erros
  modules/
    auth/             login, usuário logado, troca de senha
    users/            contas de voluntários e coordenação
    animals/          fichas, status + histórico, fotos, vacinas
    public/           catálogo, apadrinhamento, ficha pública, contagem de acessos
    share/            página de compartilhamento com Open Graph
    settings/         nome da ONG, WhatsApp, Instagram…
    stats/            números do painel inicial
```

## Requisitos atendidos

| Req. | Onde |
| --- | --- |
| RF01 cadastro (nome, idade aprox., porte, vacinação, castração, comportamento) | `POST /animals` |
| RF02 fotos com compressão automática | `POST /animals/:id/photos` → `lib/images.ts` (máx. 1600px JPEG + miniatura 600px) |
| RF03 editar dados e fotos | `PUT /animals/:id`, `PUT /animals/:id/photos/order`, `DELETE /animals/:id/photos/:photoId` |
| RF04 status com motivo quando Indisponível | `POST /animals/:id/status` |
| RF05 histórico automático (data, responsável, observação) | tabela `StatusChange`, `GET /animals/:id/history` |
| RF06 marcar apadrinhamento | campos `needsSponsorship` / `sponsorshipNeeds` |
| RF07 catálogo público só com disponíveis, filtro por porte | `GET /public/animals?size=` |
| RF08 WhatsApp com mensagem pronta | número em `GET /public/settings` (link `wa.me` montado no frontend) |
| RF09 painel só para voluntários autorizados | JWT + permissões por papel |
| RF10 página individual com prévia nas redes | `GET /share/animais/:id` (ver abaixo) |
| RNF05 senhas com hash, fotos sem GPS | bcrypt (custo 12); o sharp descarta todos os metadados EXIF antes do envio ao Storage |

### Página de compartilhamento (RF10)

O frontend é uma SPA, então o WhatsApp/Facebook não enxergariam a foto e o nome
de cada animal. O botão **Compartilhar** usa `PUBLIC_API_URL/share/animais/:id`,
que devolve um HTML com as meta tags Open Graph (a imagem aponta para o bucket)
e redireciona a pessoa para `FRONTEND_URL/animais/:id`. Para o link ficar com o
domínio da ONG, faça o proxy reverso encaminhar `/share/*` para esta API.

## API

Rotas autenticadas exigem `Authorization: Bearer <token>`. Erros seguem
`{ message, code, fields? }`, com mensagens em pt-BR.

Listagens aceitam `page`, `pageSize`, `sortBy`, `sortOrder` e respondem:

```json
{ "data": [], "meta": { "page": 1, "pageSize": 20, "total": 0, "totalPages": 0, "sortBy": "name", "sortOrder": "asc" } }
```

| Método | Rota | Permissão |
| --- | --- | --- |
| POST | `/auth/login` | — (limite de 20 tentativas / 15 min) |
| GET | `/auth/me` · PUT `/auth/password` | logado |
| GET/POST | `/animals` · GET/PUT/DELETE `/animals/:id` | ver / editar / remover animais |
| POST | `/animals/:id/status` · GET `/animals/:id/history` | mudar status / ver |
| POST/PUT/DELETE | `/animals/:id/photos…` | editar |
| GET/POST/PUT/DELETE | `/animals/:id/vaccines…` | ver / editar |
| GET/POST/PUT/DELETE | `/users…` | coordenação |
| GET/PUT | `/settings` | logado / coordenação |
| GET | `/stats` | logado |
| GET | `/public/settings`, `/public/animals`, `/public/animals/:id`, `/public/sponsorships` | público |
| POST | `/public/events` | público (contagem agregada, sem dados do visitante) |
| GET | `/share/animais/:id` (e `/uploads/*` só no modo local) | público |

### Papéis

| Permissão | Voluntário(a) | Coordenação |
| --- | :-: | :-: |
| Ver, cadastrar e editar animais, fotos e vacinas | ✓ | ✓ |
| Mudar status | ✓ | ✓ |
| Remover fichas | | ✓ |
| Gerenciar usuários e configurações | | ✓ |

Os valores do bitmap ficam em `src/lib/permissions.ts` e são espelhados em
`Frontend/src/utils/permissions.ts`.

## Produção (custo zero ou mínimo — RNF07)

- Banco e fotos: Supabase (plano gratuito: 500 MB de banco e 1 GB de Storage — as fotos comprimidas têm ~150 KB).
- API: qualquer host Node atrás de HTTPS (RNF05). Não precisa de disco persistente.
- Defina `JWT_SECRET` forte, `PUBLIC_API_URL`, `FRONTEND_URL` e `CORS_ORIGINS`; rode `npm run build && npm run db:deploy && npm start`.
- A chave secreta do Supabase fica só nas variáveis do servidor.
- Projetos gratuitos do Supabase pausam após 7 dias sem acesso; o uso diário da ONG evita isso.

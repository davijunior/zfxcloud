# ZFX Cloud — Contexto para Claude

## O que é
Painel SaaS para clientes da ZFX Software (zfxsoftware.com). Leo (Leonardo) gerencia hospedagem de ~10 clientes via Hostinger e oferece serviços extras (Nuvem ZFX, CRM ZFX). O painel permite que cada cliente veja apenas suas próprias cotas.

## Stack
- **Monorepo**: Turborepo + pnpm (`pnpm dev` na raiz sobe tudo)
- **API**: Fastify 4 + TypeScript + Zod — porta 3001 (`apps/api`)
- **Portal cliente**: Next.js 14 App Router — porta 3000 (`apps/web`)
- **Admin**: Next.js 14 App Router — porta 3002 (`apps/admin`)
- **DB**: PostgreSQL + Prisma (`packages/database`)
- **Cache**: Redis + ioredis
- **Pagamentos**: InfinitePay REST API (`apps/api/src/lib/infinitepay.ts`)
- **Hostinger**: API em `https://developers.hostinger.com/api/` — token em `.env` (`HOSTINGER_API_TOKEN`)
- **Auth**: JWT (jose) + httpOnly cookies + refresh token rotation

## Estrutura da API
Cada módulo em `apps/api/src/modules/{nome}/` tem `{nome}.service.ts` + `{nome}.routes.ts`.
Rotas registradas em `apps/api/src/server.ts` sob prefixo `/api/v1/`.

## Hierarquia de acesso
| Role | Quem | O que acessa |
|---|---|---|
| `MAIN_ADMIN` | `admin@zfxsoftware.com` | Tudo — todos os clientes, catálogo, sub_admins |
| `ADMIN` | `leonarman01@gmail.com` | Somente clientes atribuídos pelo MAIN_ADMIN |
| `CLIENT` | Clientes | Somente suas próprias cotas (`/api/v1/services/my`) |

Decorators Fastify: `authenticate`, `authenticateAdmin`, `authenticateMainAdmin`.

## Cotas de serviço ("cotas")
Catálogo em `zfx_services`. Cotas contratadas em `client_services` (relação userId ↔ serviceId).
- **Nuvem ZFX** (slug: `cloud`) — hospedagem gerenciada
- **CRM ZFX** (slug: `crm`) — acesso ao Veridi CRM
- Clara Seguros → cloud
- Fazzini Treinamentos → cloud + crm

## Sync Hostinger → ZFX (fluxo principal)
1. Leo adiciona site no hPanel da Hostinger
2. Admin chama `POST /api/v1/hostinger-sync/full` (ou `/import`)
3. Novos sites viram clientes com `pendingInvite: true` e `isActive: false`
4. Admin preenche email/nome real e chama `POST /api/v1/hostinger-sync/activate/:userId`
5. Cliente recebe credenciais e acessa o portal

## Módulos novos (implementados, ainda sem frontend)
- `services/` — catálogo + cotas por cliente
- `admin-access/` — MAIN_ADMIN atribui clientes a sub_admins
- `hostinger-sync/` — detecção de novos sites + ativação de clientes

## O que falta implementar
- [ ] **Frontend do portal cliente** (`apps/web`) — dashboard mostrando cotas ativas do usuário logado
- [ ] **Frontend do admin** (`apps/admin`) — listagem de clientes filtrada por role, tela de sync Hostinger, tela de atribuição de sub_admins
- [ ] **Envio de e-mail** ao ativar cliente (integrar SMTP/Resend no `activate` endpoint)
- [ ] **Cron automático** de sync Hostinger (ex: a cada 30min, chamar `/hostinger-sync/full`)
- [ ] **Webhook ou polling** para detectar novo site em tempo real
- [ ] **Tela de cotas** no portal — card por serviço com status, uso de disco, link do CRM
- [ ] **ZFX → Hostinger** (reverso) — ao criar cliente no admin ZFX, opção de provisionar site na Hostinger via `hosting_createWebsiteV1`

## Credenciais de dev
```
MAIN_ADMIN : admin@zfxsoftware.com  / ZFX@2026
SUB_ADMIN  : leonarman01@gmail.com  / ZFX@2026
Clientes   : contato@{dominio}      / ZFX@2026
```
DB: `postgresql://zfx:zfxdev123@localhost:5432/zfxcloud`
Redis: `redis://localhost:6379`

## Comandos úteis
```bash
pnpm dev              # sobe API + web + admin
pnpm db:migrate       # aplica migrations
pnpm db:seed          # popula com dados reais da Hostinger
pnpm db:studio        # abre Prisma Studio
docker compose -f infra/docker-compose.yml up -d  # sobe Postgres + Redis
```

# ProCon Deployment Guide

## Deployment Shape

Deploy this monorepo as separate services:

| Service | Root directory | Build command | Start command |
|---|---|---|---|
| Web | `apps/web` or repo root with filter | `pnpm --filter web build` | `pnpm --filter web start` |
| API | `apps/api` or repo root with filter | `pnpm --filter api build` | `pnpm --filter api start` |
| Contract parser worker | repo root | `pnpm --filter api build` | `pnpm --filter api worker` |
| SLA checker | repo root | `pnpm --filter api build` | `pnpm --filter api sla-checker` |
| RAG updater | repo root | `pnpm --filter api build` | `pnpm --filter api rag-updater` |

For platforms that deploy the full monorepo, use:

```bash
pnpm install --frozen-lockfile
pnpm build
```

Then set each service start command to one of the commands above.

## Required Infrastructure

- PostgreSQL database reachable by `DATABASE_URL`
- Redis instance reachable by `REDIS_URL`
- Supabase Storage bucket for contract files
- OpenAI API key for AI extraction
- Clerk app for production authentication

## Production Environment

Set these on the API service and worker services:

```env
NODE_ENV="production"
DATABASE_URL="postgresql://..."
REDIS_URL="redis://..."
LLM_PROVIDER="openai"
OPENAI_API_KEY="..."
OPENAI_MODEL="gpt-5.5"
OPENAI_MAX_OUTPUT_TOKENS="4096"
SUPABASE_URL="https://your-project.supabase.co"
SUPABASE_SERVICE_KEY="..."
SUPABASE_STORAGE_BUCKET="contracts"
CLERK_PUBLISHABLE_KEY="..."
CLERK_SECRET_KEY="..."
SKIP_AUTH="false"
ADMIN_EMAILS="admin@company.com"
RESEND_API_KEY=""
EMAIL_FROM="noreply@your-domain.com"
```

Set these on the web service:

```env
NODE_ENV="production"
NEXT_PUBLIC_API_URL="https://your-api-domain"
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="..."
NEXT_PUBLIC_CLERK_SIGN_IN_URL="/sign-in"
NEXT_PUBLIC_CLERK_SIGN_UP_URL="/sign-up"
NEXT_PUBLIC_SKIP_AUTH="false"
```

## Database Release Steps

Before starting the new API version, run:

```bash
pnpm db:deploy
```

Seed only non-production demo environments:

```bash
pnpm db:seed
```

## Smoke Tests

After deployment:

```bash
curl https://your-api-domain/health
curl https://your-api-domain/ready
```

Then verify:

- Web login redirects through Clerk.
- `/workspace` loads with live API data.
- Contract upload stores a file in Supabase Storage.
- Contract parsing creates a BullMQ job and the worker moves the contract to review.
- SLA checker and RAG updater processes stay running.

## Rollback Triggers

- API `/health` fails for more than 2 minutes.
- API `/ready` reports database or Redis as `error`.
- Worker cannot connect to Redis.
- New uploads do not appear in Supabase Storage.
- Contract parsing jobs fail due to OpenAI or extraction schema errors.
- Login or role sync fails for production users.

## Known Deployment Notes

- The API, worker, SLA checker, and RAG updater are separate long-running Node processes.
- Redis is required for parsing jobs and dashboard cache. API health can start without Redis, but parsing will not work.
- Local filesystem storage is a development fallback only. Production must set Supabase Storage env vars.
- `pnpm db:migrate` is for local development. Use `pnpm db:deploy` in production.

# Contributing to ProCon

This repository contains the ProCon AI contract intelligence platform. Keep changes focused, documented, and safe for deployment.

## Before You Start

1. Read `README.md` and `docs/deployment-guide.md`.
2. Create a feature branch from the default branch.
3. Do not commit secrets, local files, uploaded contracts, generated build output, or logs.
4. Keep implementation changes close to the relevant app or package.

## Local Setup

```bash
pnpm install
docker-compose up -d
pnpm db:migrate
pnpm db:seed
```

For local development, use environment variables based on `.env.example`.

Required local services:

- PostgreSQL on `localhost:5432`
- Redis on `localhost:6379`
- API on `localhost:3001`
- Web app on `localhost:3000`

## Environment Rules

Never commit real values for:

- `OPENAI_API_KEY`
- `ANTHROPIC_API_KEY`
- `CLERK_SECRET_KEY`
- `SUPABASE_SERVICE_KEY`
- database passwords outside local examples
- uploaded contract PDFs or DOCX files

Use `.env.example` for placeholder names only.

## Branches

Use short descriptive branch names:

```text
feature/legal-citations
fix/contract-upload-defaults
deploy/docker-healthcheck
```

Avoid mixing unrelated work in one branch.

## Commit Messages

Use clear imperative messages:

```text
Add Legal AI citation display
Fix AI extraction invalid date handling
Update deployment environment checklist
```

## Development Checks

Run the smallest relevant checks before opening a pull request:

```bash
pnpm --filter web exec tsc --noEmit --pretty false
pnpm --filter api lint
pnpm build
```

If a check cannot run locally, explain the reason in the pull request.

## Pull Requests

Every pull request should include:

- what changed
- why it changed
- how it was tested
- deployment impact
- screenshots for UI changes
- any known limitations

For Legal AI, contract extraction, policy checks, or manager Q&A changes, include the data source and citation behavior in the PR description.

## Review Standards

Reviewers should check:

- contract data remains tenant-safe
- AI outputs are traceable to evidence where possible
- human review flows are preserved for risky decisions
- API responses are typed in the web client
- deployment environment variables are documented
- generated files are not committed

## Deployment Notes

Before deployment:

1. Confirm Docker services or managed Postgres/Redis are available.
2. Run database migrations.
3. Confirm required environment variables are set.
4. Start API, web, and worker processes.
5. Smoke test upload, AI extraction, legal review, compliance check, and Manager Q&A.

## Security

Report security issues privately. Do not create public issues containing secrets, private contracts, customer data, or exploitable details.

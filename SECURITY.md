# Security Policy

## Sensitive Data

Do not publish secrets, API keys, uploaded contracts, private customer data, database dumps, or logs.

The following files and folders must stay out of Git:

- `.env`
- `.env.*.local`
- `logs/`
- `.local-storage/`
- uploaded `.pdf` and `.docx` files
- generated build output such as `.next/`, `dist/`, and `.turbo/`

## Reporting

Report security issues privately to the repository owner. Do not create public issues with exploitable details or sensitive contract data.

## Local Development

Use `SKIP_AUTH=true` only for local development. Production deployments must use real authentication, configured secrets, managed storage, and restricted database access.

## AI and Legal Safety

Legal AI outputs must remain reviewable by humans. Features that answer legal, compliance, or manager questions should include citations or evidence references whenever source material exists.

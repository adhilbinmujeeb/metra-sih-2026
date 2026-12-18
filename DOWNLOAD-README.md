# Metra source download

This archive contains the source of the deployed Metra Legal Metrology pilot.

## Built with
- React and TypeScript, using the Vinext app router.
- Tailwind CSS and Radix/Shadcn UI components.
- Cloudflare Workers for server routes.
- Cloudflare D1 (SQLite) for records and Cloudflare R2 for uploaded files.
- Cloudflare-compatible hosting and custom D1-backed email/password sign-in.

## Contents
- app/: portal screens, API endpoints, certificate and documentation pages.
- db/ and drizzle/: schema definitions and database migrations.
- components/, hooks/, lib/, public/: reusable UI, shared code, and assets.
- tests/: server workflow checks.
- docs/: architecture and validation notes.
- package.json and pnpm-lock.yaml: dependencies and reproducible versions.
- scripts/ and build/: framework and deployment support.

Start with README.md and docs/ARCHITECTURE.md. Extract the ZIP and open the metra folder in an editor such as VS Code.

Installed dependency folders, generated build output, Git history, credentials, and temporary files are excluded. Live database contents and user-uploaded documents are stored separately in the hosted services.

Running this app requires configuring Cloudflare database/object-storage bindings. The source contains the identity of the existing Site; use the platform's setup workflow for any separate deployment rather than reusing that Site ID.

Certificates remain pilot certificates. Official government signing is not configured.

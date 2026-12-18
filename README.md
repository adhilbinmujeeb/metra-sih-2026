# Metra — Legal Metrology Portal

A working private pilot for weighing and measuring instrument verification, based on Problem Statement 26036.

## Included

Responsive dashboard; custom email/password registration and sign-in; applications and instrument registry; officer/GATC allocation; digital inspection observations and tolerance checks; saved files; QR-enabled printable pilot certificates; renewal history and in-app reminders; CSV reports; stakeholder profiles and server-enforced role approval.

Sample records are labeled and can be filtered out. All certificates remain explicitly marked pilot certificates pending official authority onboarding and signing.

## Documentation

See `docs/ARCHITECTURE.md` or the in-app `/documentation` page for architecture, access controls, data model, deployment, and operational limitations.

## Verification

`node node_modules/typescript/bin/tsc --noEmit`

`node --disable-warning=ExperimentalWarning --experimental-loader ./tests/loader.mjs tests/workflow.mjs`

The lifecycle checks execute the actual server route handlers against SQLite with a D1-compatible test adapter and a simulated identity/R2 boundary. They cover access isolation, role approval, scheduling, validation, file authorization, immutable results, certificate generation, and re-verification. They do not simulate the hosting dispatcher or browser rendering.

For deployment, use the registered Sites project in `.openai/hosting.json`, its existing source branch, generated Drizzle migrations, and the Sites build/package/publish workflow. Do not substitute another project ID or expose credentials.

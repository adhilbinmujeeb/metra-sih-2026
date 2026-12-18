# Metra — verification portal

Implements the workflow described in Problem Statement 26036. This deployment is a private pilot with clearly labeled sample records. It is not an official government verification service.

## Stack and deployment

React 19 + TypeScript; Vinext app router; shared Radix/Shadcn components; Recharts; qrcode. Cloudflare Worker server, D1 SQLite database (`DB`), and R2 object storage (`BUCKET`). Sites owns provisioning, source versions, migrations, and private publication.

Production build: `node /root/.codex/plugins/cache/openai-curated-remote/sites/0.1.62/scripts/build-site.mjs`.
Schema changes: update `db/schema.ts`, run the project's `db:generate` script, inspect generated SQL, append migrations and preserve previously applied files. Keep credentials out of source. Save and deploy the exact pushed revision using Sites.

## Data model

- members: platform identity, profile, approved role, requested role, district, sample marker, notification read timestamp.
- instruments: owner, classification, serial/manufacturer/model, capacity/interval, location.
- applications: instrument and owner, type, status, assigned officer, appointment, observations, readings.
- certificates: unique application and number, immutable JSON snapshot, QR token, SHA-256 digest, validity.
- attachments: application, uploader, object key, original filename, type, size.
- activity: actor, application, action, timestamp.
- settings: atomic first-administrator claim and idempotent sample dataset version.

Prepared statements handle every application query. Database batches group related writes. Unique indexes protect instrument/owner serials, one open application per instrument, and certificate identifiers. State-transition writes guard against completed-record modification.

## Identity and access

Custom email/password authentication supplies authenticated identity. Passwords use a unique random salt and PBKDF2-HMAC-SHA-256 with 600,000 iterations; D1 stores only the derived password hash and a SHA-256 hash of each opaque session token. Session cookies are HttpOnly, SameSite=Lax and Secure over HTTPS. Login failures are throttled in D1. Only server code decides permissions. Every self-registered user starts as Business. An authorized deployer must provision the initial administrator directly in D1 after that administrator's account has been registered; LMO and GATC requests then need administrator approval.

To provision an initial administrator in a local deployment, use an authorized D1 session to run `UPDATE members SET role='Administrator', requested_role=NULL WHERE email='<administrator email>';`. Do not expose this capability through a public route.

Business: owned records. LMO/GATC: own records and explicitly assigned applications. Administrator: all records, allocation, role approvals. File downloads and QR routes repeat application access checks. Directory contact details are limited for non-administrators. App-owned passwords and public OAuth are intentionally absent; hosted access policy controls audience.

## Lifecycle

Pending → Scheduled → optional Under review → Verified or Rejected. An officer/admin submits measured values, nominal values, maximum permissible errors, units, and observations. Errors outside entered tolerance block passing. The officer supplies a future validity date; there is no unverified statutory-interval assumption. Results and uploads are locked after completion. Re-verification uses the same instrument with a new application and retains history.

## Certificates

Random UUID QR token, immutable snapshot, SHA-256 consistency check and metadata comparison. QR URLs use the registered Site origin. Rendering uses the snapshot. A4 print supports browser Save as PDF. No PKI or official government signing is configured. Every certificate says PILOT CERTIFICATE; sample certificates also say SAMPLE RECORD. QR lookup is available to authorized signed-in users only while the Site remains private.

## Uploads, reminders and exports

Up to six PDF/JPEG/PNG attachments, maximum 5 MB each. File signatures are checked server-side. Generated R2 keys avoid filename traversal. Downloads force attachment disposition and nosniff. Failed metadata writes clean up the uploaded object. Attachments are private to record-authorized viewers.

In-app due/overdue reminders are computed on data loads and a 60-second refresh, with per-member read timestamps. No outbound email/SMS is sent. Exports are CSV and escape potentially executable cell prefixes.

## Validation and limitations

Validate production bundling, TypeScript, generated migration SQL, and the core lifecycle/authorization guards. Browser QA and WebMCP runtime validation require a permitted supported browser context; static build is not a substitute for those checks.

For departmental production use: approve legal test procedures and intervals, onboard genuine officers and centers, configure official digital signing/templates, conduct operational security and accessibility reviews, enable backup/monitoring/audit retention, and design public minimal-disclosure verification separately from private applications. Current activity history is retained in D1; long-term archival and outbound notifications are not configured. Pilot seed rows are fictional, marked sample, generated on the first administrator data load, and can be excluded with filters.

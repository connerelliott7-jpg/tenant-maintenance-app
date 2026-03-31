# Tenant Maintenance Intake App

Simple tenant-facing maintenance request app for `1517 Brookbank Ave, Charleston, SC 29412` built with Next.js, TypeScript, Tailwind CSS, Prisma, and SQLite.

## What it does

- Renders a single resident-style maintenance request form.
- Configures the form for one duplex with `Unit A` and `Unit B`.
- Validates submissions on the client and server.
- Stores every ticket in the database.
- Sends a formatted email notification to the configured admin address.
- Optionally sends a confirmation email to the tenant.
- Supports one optional attachment for the MVP.

## Stack

- Next.js App Router
- TypeScript
- Tailwind CSS v4
- Prisma ORM
- SQLite for local development
- Resend for email delivery

## Setup

1. Install dependencies:

```bash
npm install
```

2. Copy the example env file:

```bash
cp .env.example .env
```

3. Update `.env` with your values:

```env
DATABASE_URL="file:./prisma/dev.db"
ADMIN_NOTIFICATION_EMAIL="manager@example.com"
EMAIL_PROVIDER_API_KEY="re_xxxxxxxxx"
EMAIL_FROM="Maintenance Desk <maintenance@example.com>"
```

4. Create the local database and Prisma client:

```bash
npm run db:push
```

5. Start the app:

```bash
npm run dev
```

Open `http://localhost:3000`.

## Environment variables

- `DATABASE_URL`: Prisma datasource URL. The default local SQLite value is `file:./prisma/dev.db`.
- `ADMIN_NOTIFICATION_EMAIL`: Where maintenance notifications are sent.
- `EMAIL_PROVIDER_API_KEY`: Resend API key used for outbound email.
- `EMAIL_FROM`: Verified sender address used for admin notifications and tenant confirmations.
- `NEXT_PUBLIC_API_BASE_URL`: Optional. Use this when the frontend is deployed separately from the backend, for example on Cloudflare Pages.
- `ALLOWED_ORIGIN`: Optional for same-origin local use, required when the frontend is hosted on a different origin and posts to this backend.

## How email works

- On every successful submission, the app saves the ticket first.
- It then sends an admin notification email with a plain-text and HTML version.
- The subject format is `New Maintenance Ticket - [Priority] - 1517 Brookbank Ave - Unit [A/B] - [Subject]`.
- Notification emails include the fixed property address, selected unit, tenant contact details, request details, access instructions, permission to enter, submitted timestamp, and ticket ID.
- It also attempts a tenant confirmation email using the submitted tenant email address.
- If email env vars are not configured yet, the ticket still saves successfully and the UI explains that email delivery is disabled in the current environment.

## Attachment handling

- The MVP accepts one optional attachment.
- Allowed file types: JPG, PNG, WEBP, PDF.
- Max file size: 5 MB.
- Files are written to `public/uploads/` for local development.
- Uploaded files are not sent as email attachments in this MVP. The notification email includes the saved attachment path instead.
- Local disk storage is fine for the MVP, but you should move attachments to object storage before production deployment.

## Changing the destination email

Update `ADMIN_NOTIFICATION_EMAIL` in `.env`, then restart the dev server.

## Cloudflare Pages frontend

This project can be deployed with Cloudflare Pages as the frontend while keeping the ticket API on a separate backend deployment.

Recommended setup:

1. Deploy the frontend app to Cloudflare Pages.
2. Deploy the backend app somewhere with a Node runtime and writable storage if you want to keep the current SQLite plus local-upload MVP behavior.
3. Set `NEXT_PUBLIC_API_BASE_URL` in the Pages frontend environment to your backend base URL.
4. Set `ALLOWED_ORIGIN` in the backend environment to your Cloudflare Pages URL.

Example:

```env
NEXT_PUBLIC_API_BASE_URL="https://maintenance-api.example.com"
ALLOWED_ORIGIN="https://tenant-maintenance-app.pages.dev"
```

Important limitations for the current MVP architecture:

- Cloudflare Pages is a good fit for the frontend.
- The production backend in this repo now lives in `worker/` and uses Cloudflare Workers plus D1 instead of the local Next.js route.
- Attachment bytes are not persisted in the Worker deployment. The backend stores attachment metadata only.
- Local Next.js development can still use Prisma + SQLite if you want a local-only MVP flow.

## Cloudflare Worker backend

- Worker entrypoint: `worker/index.ts`
- D1 migration: `worker/migrations/0001_init.sql`
- Worker config: `worker/wrangler.jsonc`

Required backend vars or secrets:

- `ADMIN_NOTIFICATION_EMAIL`
- `EMAIL_PROVIDER_API_KEY`
- `EMAIL_FROM`
- `ALLOWED_ORIGIN`

Useful commands:

```bash
npm run api:dev
npm run api:deploy
wrangler d1 migrations apply tenant-maintenance-db --remote
```

## Useful commands

```bash
npm run dev
npm run lint
npm run build
npm run db:push
npm run prisma:generate
```

## Notes

- Prisma is configured with SQLite for the local MVP. Moving to Postgres later should mainly be a datasource change plus a migration pass.
- There is intentionally no admin portal, landlord dashboard, or ticket management UI in this app.

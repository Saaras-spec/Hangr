# Hangr

Hangr is an AI wardrobe and outfit application. Users can upload photos of their clothes once, organize their digital wardrobe, and (in later phases) build outfits, receive AI recommendations, and preview outfits via virtual try-on.

Phase 1 establishes the core foundation: monorepo, PostgreSQL + Prisma database, Google OAuth + JWT cookie authentication, S3-compatible presigned image uploads (Supabase Storage, Cloudflare R2, or AWS S3), a minimal Next.js wardrobe UI, and GitHub Actions CI.

## Architecture

```mermaid
flowchart LR
  Web["Next.js Web (apps/web :3000)"]
  API["NestJS API (apps/api :4000)"]
  DB["PostgreSQL 16 + pgvector"]
  Redis["Redis 7"]
  S3["S3-Compatible Storage (Private Bucket)"]
  Google["Google OAuth 2.0"]

  Web -->|"API calls (httpOnly JWT cookie)"| API
  Web -->|"Direct PUT via presigned URL"| S3
  Web -->|"OAuth redirect"| Google
  Google -->|"OAuth callback"| API
  API -->|"Prisma (@hangr/db)"| DB
  API -->|"Cache / future queue"| Redis
  API -->|"Presigned PUT/GET & deletes"| S3
```

## Prerequisites

- **Node.js** >= 20
- **pnpm** >= 9 (configured with `12.29.0`)
- **Docker** & **Docker Compose**

## Local Setup

1. **Clone the repository**

   ```bash
   git clone <repo-url>
   cd Hangr
   ```

2. **Configure environment variables**

   Create a `.env` file in the repository root:

   ```env
   NODE_ENV=development
   PORT=4000

   DATABASE_URL=postgresql://hangr:hangr@127.0.0.1:5432/hangr?schema=public
   REDIS_URL=redis://127.0.0.1:6379

   S3_ENDPOINT=https://<project-ref>.storage.supabase.co/storage/v1/s3
   S3_REGION=<region-from-supabase-dashboard>
   S3_BUCKET=hangr-media
   S3_ACCESS_KEY=<your-s3-access-key>
   S3_SECRET_KEY=<your-s3-secret-key>
   S3_FORCE_PATH_STYLE=true

   GOOGLE_CLIENT_ID=<your-google-client-id>
   GOOGLE_CLIENT_SECRET=<your-google-client-secret>
   GOOGLE_CALLBACK_URL=http://127.0.0.1:4000/api/v1/auth/google/callback

   JWT_SECRET=<replace-with-a-long-random-secret-at-least-16-chars>

   WEB_URL=http://127.0.0.1:3000
   API_URL=http://127.0.0.1:4000
   COOKIE_DOMAIN=
   ```

   Also create `apps/web/.env.local` so Next.js loads `NEXT_PUBLIC_API_URL`:

   ```env
   NEXT_PUBLIC_API_URL=http://127.0.0.1:4000
   ```

3. **Configure Object Storage (Supabase Storage or any S3-compatible provider)**

   Hangr works with any S3-compatible object storage provider (Supabase Storage, Cloudflare R2, AWS S3). **Supabase Storage** is a convenient free option for development:
   1. Create a project in [Supabase](https://supabase.com/).
   2. Under **Storage**, create a **private** bucket named `hangr-media` (public access disabled).
   3. Under **Project Settings > Storage > S3 Access Keys**, generate an S3 access key ID and secret access key.
   4. Set `S3_ENDPOINT=https://<project-ref>.storage.supabase.co/storage/v1/s3`, `S3_REGION=<region>`, `S3_BUCKET=hangr-media`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, and `S3_FORCE_PATH_STYLE=true` in `.env`.

4. **Start local infrastructure**

   ```bash
   docker compose up -d
   ```

   This starts PostgreSQL 16 (`pgvector/pgvector:pg16`) on port `5432` and Redis 7 on port `6379`.

5. **Install dependencies**

   ```bash
   pnpm install
   ```

6. **Run database migrations and seed**

   ```bash
   pnpm db:migrate
   pnpm db:seed
   ```

7. **Start development servers**

   ```bash
   pnpm dev
   ```

   - Web: http://127.0.0.1:3000
   - API: http://127.0.0.1:4000/api/v1 (Health check: `GET /api/v1/health`)

## Creating Google OAuth Credentials

1. Open the [Google Cloud Console](https://console.cloud.google.com/).
2. Create or select a project, then navigate to **APIs & Services > Credentials**.
3. Configure the **OAuth consent screen** (External, add your test user emails if in testing mode).
4. Click **Create Credentials > OAuth client ID** and choose **Web application**.
5. Add **Authorized JavaScript origins**:
   - `http://127.0.0.1:3000`
   - `http://127.0.0.1:4000`
6. Add **Authorized redirect URIs**:
   - `http://127.0.0.1:4000/api/v1/auth/google/callback`
7. Copy the **Client ID** and **Client Secret** into `.env` as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

## Folder Structure

```text
hangr/
├── apps/
│   ├── api/                 # NestJS REST API (/api/v1)
│   └── web/                 # Next.js App Router frontend
├── packages/
│   ├── db/                  # Prisma schema, migrations, singleton client, seed
│   └── shared/              # Shared Zod schemas, DTO types, and constants
├── .github/workflows/
│   └── ci.yml               # Lint, typecheck, test, and build CI
├── docker-compose.yml       # Postgres and Redis
├── pnpm-workspace.yaml
├── tsconfig.base.json
└── turbo.json
```

## Useful Scripts

- `pnpm dev` — Run `web` and `api` in dev mode
- `pnpm build` — Build all packages and apps
- `pnpm lint` — Lint all workspaces
- `pnpm typecheck` — Typecheck all workspaces
- `pnpm test` — Run unit tests
- `pnpm db:migrate` — Apply Prisma migrations in dev
- `pnpm db:studio` — Open Prisma Studio
- `pnpm db:seed` — Seed the demo user

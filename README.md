# Hangr

Hangr is an AI wardrobe and outfit application. Users can upload photos of their clothes once, organize their digital wardrobe, and (in later phases) build outfits, receive AI recommendations, and preview outfits via virtual try-on.

Phase 1 establishes the core foundation: monorepo, PostgreSQL + Prisma database, Google OAuth + JWT cookie authentication, S3-compatible presigned image uploads (MinIO locally / R2 or S3 in production), a minimal Next.js wardrobe UI, and GitHub Actions CI.

## Architecture

```mermaid
flowchart LR
  Web["Next.js Web (apps/web :3000)"]
  API["NestJS API (apps/api :4000)"]
  DB["PostgreSQL 16 + pgvector"]
  Redis["Redis 7"]
  S3["MinIO / S3 / R2 (Private Bucket)"]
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

   ```bash
   cp .env.example .env
   ```

   Also create `apps/web/.env.local` so Next.js loads `NEXT_PUBLIC_API_URL`:

   ```env
   NEXT_PUBLIC_API_URL=http://127.0.0.1:4000
   ```

   Update `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `JWT_SECRET`, and the Supabase Storage keys in `.env` (see [Creating Google OAuth Credentials](#creating-google-oauth-credentials)).

3. **Start local infrastructure**

   ```bash
   docker compose up -d
   ```

   This starts:
   - PostgreSQL 16 (`pgvector/pgvector:pg16`) on port `5432`
   - Redis 7 on port `6379`
   - MinIO on ports `9000` (API) and `9001` (console), plus `minio-init` which creates the private `hangr-media` bucket

4. **Install dependencies**

   ```bash
   pnpm install
   ```

5. **Run database migrations and seed**

   ```bash
   pnpm db:migrate
   pnpm db:seed
   ```

6. **Start development servers**

   ```bash
   pnpm dev
   ```

   - Web: http://localhost:3000
   - API: http://localhost:4000/api/v1 (Health check: `GET /api/v1/health`)

## Creating Google OAuth Credentials

1. Open the [Google Cloud Console](https://console.cloud.google.com/).
2. Create or select a project, then navigate to **APIs & Services > Credentials**.
3. Configure the **OAuth consent screen** (External, add your test user emails if in testing mode).
4. Click **Create Credentials > OAuth client ID** and choose **Web application**.
5. Add **Authorized JavaScript origins**:
   - `http://localhost:3000`
   - `http://localhost:4000`
6. Add **Authorized redirect URIs**:
   - `http://localhost:4000/api/v1/auth/google/callback`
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
├── docker-compose.yml       # Postgres, Redis, MinIO + bucket init
├── .env.example             # Environment variable template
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

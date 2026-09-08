# LLM Watchdog: Production Deployment Guide

This guide details the complete, step-by-step procedure for deploying the **LLM Watchdog** application to production on **Vercel** with a managed **PostgreSQL** database (**Neon** or **Supabase**).

---

## Architecture Overview

```text
[Client Application with llm-watchdog SDK]
       │
       ▼ (HTTPS POST /api/v1/ingest with Bearer saas_live_...)
[Vercel Serverless Functions (Next.js 14 App Router)]
       │
       ▼ (Connection Pooling / SSL)
[Managed PostgreSQL (Neon or Supabase)]
  └── TelemetryTrace (Indexed on workspaceId, apiKeyId, status, createdAt)
  └── User, Workspace, ApiKey, AlertRule
```

---

## Step 1: Provision a Managed PostgreSQL Database

### Option A: Neon Serverless PostgreSQL (Recommended)
1. Sign up or log in at [neon.tech](https://neon.tech).
2. Create a new project (e.g., `llm-watchdog-prod`).
3. Under the **Dashboard**, copy the **Pooled Connection String** (ends with `?sslmode=require`).
   - Format:
     ```bash
     postgresql://[user]:[password]@[ep-id]-pooler.[region].aws.neon.tech/[dbname]?sslmode=require
     ```
   *(Neon's connection pooler uses PgBouncer to manage thousands of concurrent serverless database connections efficiently).*

### Option B: Supabase
1. Sign up or log in at [supabase.com](https://supabase.com).
2. Create a new project.
3. Go to **Project Settings > Database > Connection Pooling**.
4. Copy the **Transaction connection pooler** URI (port `6543`) with `?pgbouncer=true`.
   - Format:
     ```bash
     postgresql://postgres.[project-ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres?pgbouncer=true
     ```

---

## Step 2: Configure Prisma for PostgreSQL

In [apps/web/prisma/schema.prisma](file:///d:/LLM-Watchdog/apps/web/prisma/schema.prisma) and [prisma/schema.prisma](file:///d:/LLM-Watchdog/prisma/schema.prisma), update the datasource provider from `sqlite` to `postgresql`:

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

---

## Step 3: Initialize Database Tables & Indexes

Set your production `DATABASE_URL` in your terminal or `apps/web/.env.production`, and push the schema directly to your managed PostgreSQL database:

```bash
# In apps/web:
npx prisma db push
```

This automatically creates all tables and the high-throughput compound indexes:
- `TelemetryTrace_workspaceId_createdAt_idx`
- `TelemetryTrace_apiKeyId_createdAt_idx`
- `TelemetryTrace_status_createdAt_idx`

---

## Step 4: Configure Production Environment Variables

Generate a cryptographically secure 32-character secret for NextAuth:
```bash
openssl rand -base64 32
```

The essential environment variables needed in production:

| Variable | Description | Example |
| :--- | :--- | :--- |
| `DATABASE_URL` | Neon or Supabase PostgreSQL pooled connection URL | `postgresql://...neon.tech/neondb?sslmode=require` |
| `NEXTAUTH_SECRET` | 32+ character key for JWT token signing | `output-of-openssl-rand-base64-32` |
| `NEXTAUTH_URL` | Canonical public URL of the deployed application | `https://your-watchdog-slug.vercel.app` |

*(Note: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` are optional. When omitted, the system runs in standalone Community Tier mode with paid tiers displayed as "Coming Soon / Enterprise Request").*

---

## Step 5: Deploy to Vercel

1. Push your code to your GitHub / GitLab repository.
2. In the [Vercel Dashboard](https://vercel.com), click **Add New > Project** and import the repository.
3. **Configure Project Settings**:
   - **Framework Preset**: Next.js
   - **Root Directory**: `apps/web`
   - **Build Command**: `pnpm run build`
   - **Install Command**: `pnpm install`
4. **Add Environment Variables**:
   - Add `DATABASE_URL`, `NEXTAUTH_SECRET`, and `NEXTAUTH_URL`.
5. Click **Deploy**.

---

## Step 6: Post-Deployment Verification

1. **Register Admin User**:
   - Open your deployed domain (e.g. `https://your-app.vercel.app/register`).
   - Create your administrator account.
2. **Generate Production API Key**:
   - Navigate to `/dashboard/keys`.
   - Click **Create API Key** and copy the `saas_live_...` key.
3. **Configure Slack / Webhook Alerts**:
   - Navigate to `/dashboard/alerts`.
   - Add an alert threshold (e.g., P95 Latency > 2500ms or 429 Spikes).
   - Use the **Test Webhook** button to verify Slack delivery.
4. **Send Live Telemetry**:
   - In your AI service or agent, install and initialize the SDK:
     ```bash
     npm install llm-watchdog
     ```
     ```typescript
     import OpenAI from 'openai';
     import { initMonitor } from 'llm-watchdog';

     const monitor = initMonitor({
       apiKey: process.env.WATCHDOG_API_KEY,
       endpoint: 'https://your-app.vercel.app/api/v1/ingest',
     });

     const openai = monitor.wrapOpenAI(new OpenAI());
     ```
5. **Verify Live Dashboard**:
   - Trigger a real LLM completion.
   - Refresh `/dashboard/traces` to view live traces, latency, costs, and token counts.

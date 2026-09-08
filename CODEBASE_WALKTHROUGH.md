# LLM Watchdog: Complete Codebase Walkthrough for Python Engineers

Welcome to the **LLM Watchdog** architecture and codebase guide. If your background is in **Python** (e.g., FastAPI, SQLAlchemy, Pydantic, Celery, requests/httpx), this guide bridges the gap between modern TypeScript/Next.js and familiar Python patterns.

---

## High-Level Mental Model: Python vs. TypeScript/Next.js

| TypeScript / Next.js Stack | Python Equivalent Stack | Conceptual Role |
| :--- | :--- | :--- |
| **Prisma ORM** (`schema.prisma`, `db.ts`) | **SQLAlchemy 2.0** + **Alembic** + **Pydantic v2** | Database schema declaration, migrations, and type-safe query generation. |
| **Next.js App Router API Routes** (`app/api/**/route.ts`) | **FastAPI** (`@router.get()`, `@router.post()`) | HTTP API endpoints with async request/response serialization. |
| **`llm-watchdog` SDK** (`packages/sdk`) | **Python SDK package** (`llm_watchdog`) | Client-side client library with monkey-patching / proxying for OpenAI and Anthropic. |
| **`TelemetryQueue`** (`queue.ts`) | **`asyncio.Queue`** + background worker task / **Celery** | Asynchronous, in-memory batching buffer to dispatch telemetry without blocking LLM calls. |
| **NextAuth.js** (`lib/auth.ts`, `middleware.ts`) | **FastAPI OAuth2** + **PyJWT** + **Passlib (bcrypt)** | Authentication middleware, hashed credential checks, and encrypted JWT sessions. |
| **`fetch()` API** | **`httpx.AsyncClient`** or **`requests`** | HTTP network calls for telemetry ingestion and webhooks. |
| **React Components & Pages** (`app/**/page.tsx`) | **FastAPI + Jinja2 / HTMX** or separate **React/Vite SPA** | Declarative frontend UI, reactive client state, and dashboard rendering. |

---

## Complete End-to-End Data Flow

### 1. Ingestion Flow (When an LLM call is made)
```text
[User Application]
   │
   ▼
[wrapOpenAI / wrapAnthropic / trace()]  <-- Records start time, intercepts parameters
   │
   ▼
[Original Provider API Call (e.g., OpenAI / Anthropic)]
   │
   ▼ (Captures latency, tokens, cost, errors, schema validation)
[TelemetryQueue (packages/sdk/src/queue.ts)]  <-- In-memory buffer (batch <= 25 or 1.5s timer)
   │
   ▼ (Non-blocking HTTP POST /api/v1/ingest with Bearer saas_live_...)
[apps/web/app/api/v1/ingest/route.ts]
   │
   ├── 1. Hashes API key (SHA-256) & queries Workspace via Prisma
   ├── 2. Batch inserts TelemetryTrace records into PostgreSQL / SQLite
   └── 3. Triggers evaluateWorkspaceAlerts() asynchronously (non-blocking)
             │
             ▼
      [apps/web/lib/alert-engine.ts]
             │ (Checks P95 latency, 429 spikes, schema violations against alert rules)
             ▼
      [Slack / Discord / Webhook Notification]
```

### 2. Query Flow (When viewing the Dashboard)
```text
[Browser: Dashboard UI (/dashboard, /traces, /alerts)]
   │
   ▼ (HTTP GET /api/metrics or /api/traces with NextAuth Session Cookie)
[apps/web/middleware.ts]  <-- Validates JWT session cookie
   │
   ▼
[apps/web/lib/workspace.ts -> getAuthWorkspace()]  <-- Isolates tenant workspaceId
   │
   ▼
[Prisma Client (apps/web/lib/db.ts)]  <-- Indexed SQL queries (workspaceId, createdAt)
   │
   ▼
[JSON API Response] -> [React Client State (useState/useEffect)] -> [Recharts / Tailwind Tables]
```

---

## 1. Client SDK Package (`packages/sdk/` — `llm-watchdog`)

This package (`llm-watchdog`) is the official client library imported by end-user applications to automatically intercept and measure LLM API calls.

### [`packages/sdk/package.json`](file:///d:/LLM-Watchdog/packages/sdk/package.json)
- **What it does:** Declares the NPM package metadata for `llm-watchdog`, specifying build scripts (`tsc`), exported module types, and distribution files.
- **Python Equivalent:** `pyproject.toml` or `setup.py` defining an installable PyPI library (e.g., `llm-watchdog`).
- **Data Flow:** Build-time configuration; defines entry points when user code runs `import { initMonitor } from 'llm-watchdog'` (or in Python: `from llm_watchdog import init_monitor`).

### [`packages/sdk/src/types.ts`](file:///d:/LLM-Watchdog/packages/sdk/src/types.ts)
- **What it does:** Defines TypeScript interfaces for incoming telemetry traces (`TelemetryTraceInput`), batch payloads (`IngestBatchPayload`), and client initialization settings (`MonitorClientConfig`).
- **Python Equivalent:** `pydantic.BaseModel` or `dataclasses` (e.g., `class TelemetryTraceInput(BaseModel): provider: str, latency_ms: float`).
- **Data Flow:** Pure type definitions ensuring compile-time contract enforcement across SDK wrappers, queue buffers, and ingest calls.

### [`packages/sdk/src/token-costs.ts`](file:///d:/LLM-Watchdog/packages/sdk/src/token-costs.ts)
- **What it does:** Maintains a pricing registry mapping LLM models (`gpt-4o`, `claude-3-5-sonnet`, `gemini-1.5-pro`, `llama-3.1`) to prompt and completion dollar rates per 1,000 tokens, providing a `calculateCost()` helper.
- **Python Equivalent:** A Python dictionary with a utility function:
  ```python
  MODEL_PRICING = {"gpt-4o": {"prompt": 0.0025, "completion": 0.01}}
  def calculate_cost(model: str, prompt_tokens: int, completion_tokens: int) -> float: ...
  ```
- **Data Flow:** Called during wrapper execution right after the LLM response is received to compute `costUsd` before enqueuing the trace.

### [`packages/sdk/src/queue.ts`](file:///d:/LLM-Watchdog/packages/sdk/src/queue.ts)
- **What it does:** Implements `TelemetryQueue`, an asynchronous, in-memory buffering queue that aggregates traces and flushes them in batches (up to 25 items or every 1500ms) to `/api/v1/ingest` without blocking the main program thread.
- **Python Equivalent:** An `asyncio.Queue` with a background worker task (`asyncio.create_task(worker())`) or a thread-safe `queue.Queue` with a daemon timer thread.
- **Data Flow:**
  1. `enqueue(trace)` pushes a trace onto the internal array.
  2. If queue length reaches `maxBatchSize`, `flush()` runs immediately; otherwise, a timer (`setTimeout`) triggers `flush()`.
  3. `flush()` sends `fetch(endpoint, { body: JSON.stringify({ traces }) })`. If the network fails, it prepends un-sent traces back onto the queue.

### [`packages/sdk/src/wrappers/generic.ts`](file:///d:/LLM-Watchdog/packages/sdk/src/wrappers/generic.ts)
- **What it does:** Provides `traceExecution<T>()`, a wrapper that wraps any arbitrary async function (Groq, Google Gemini, Ollama, custom pipeline), records execution duration using `performance.now()`, optionally validates structured JSON outputs, and enqueues telemetry.
- **Python Equivalent:** A Python decorator or context manager:
  ```python
  @monitor.trace(provider="gemini", model="gemini-1.5-pro")
  async def run_pipeline(prompt): ...
  ```
- **Data Flow:**
  1. Captures `startTime = performance.now()`.
  2. Awaits the target function `fn()`.
  3. Computes `latencyMs`, counts tokens, executes `schemaValidator`, and calls `monitor.record()`.
  4. In case of an exception, logs a failed trace with `statusCode: 500` and re-throws the error to the caller.

### [`packages/sdk/src/wrappers/openai.ts`](file:///d:/LLM-Watchdog/packages/sdk/src/wrappers/openai.ts)
- **What it does:** Wraps an OpenAI client instance via JavaScript `Proxy` to automatically intercept `openai.chat.completions.create()`. It extracts prompt snippets, measures latency, counts usage tokens, checks JSON schema conformance, and pushes traces to the monitor.
- **Python Equivalent:** Monkey-patching `openai.resources.chat.Completions.create` or subclassing `OpenAI` client with a wrapper function:
  ```python
  def wrap_openai(client: OpenAI, monitor: MonitorClient):
      orig_create = client.chat.completions.create
      def custom_create(*args, **kwargs):
          start = time.perf_counter()
          res = orig_create(*args, **kwargs)
          monitor.record(...)
          return res
      client.chat.completions.create = custom_create
      return client
  ```
- **Data Flow:** When user code calls `client.chat.completions.create({...})`, the proxy intercepts the arguments, extracts the last user prompt snippet, awaits the real OpenAI API response, parses JSON conformance if `json_object` was requested, dispatches a trace to `monitor.record()`, and returns the raw response unaltered.

### [`packages/sdk/src/wrappers/anthropic.ts`](file:///d:/LLM-Watchdog/packages/sdk/src/wrappers/anthropic.ts)
- **What it does:** Wraps an Anthropic client instance via `Proxy` to intercept `anthropic.messages.create()`. It records token usage (`input_tokens`, `output_tokens`), calculates costs for Claude models, extracts text blocks, and logs traces.
- **Python Equivalent:** Dynamic function wrapping on `anthropic.resources.Messages.create`.
- **Data Flow:** Intercepts `messages.create()`, measures execution time, parses Claude's content blocks (filtering `type === 'text'`), inspects JSON output if prompted, logs telemetry to `TelemetryQueue`, and transparently returns Anthropic's message object.

### [`packages/sdk/src/index.ts`](file:///d:/LLM-Watchdog/packages/sdk/src/index.ts)
- **What it does:** Primary entry point for the SDK. Exports the `MonitorClient` class and `initMonitor(config)` factory function, orchestrating the queue, wrappers, and truncation utilities.
- **Python Equivalent:** `__init__.py` exposing the public package API (`from llm_watchdog import init_monitor, MonitorClient`).
- **Data Flow:** Instantiates `TelemetryQueue` with configuration defaults (e.g. `endpoint: "http://localhost:3000/api/v1/ingest"`), binds the OpenAI and Anthropic wrappers, and handles string truncation for privacy masking.

---

## 2. Database & Data Layer (`apps/web/prisma/`)

### [`apps/web/prisma/schema.prisma`](file:///d:/LLM-Watchdog/apps/web/prisma/schema.prisma) & [`prisma/schema.prisma`](file:///d:/LLM-Watchdog/prisma/schema.prisma)
- **What it does:** The declarative database schema. Defines models for `User`, `Account`, `Session`, `Workspace`, `WorkspaceMember`, `ApiKey`, `TelemetryTrace`, and `AlertRule`, along with relationships, constraints, and compound indexes.
- **Python Equivalent:** SQLAlchemy declarative models + Alembic migrations + Pydantic schema:
  ```python
  class TelemetryTrace(Base):
      __tablename__ = "TelemetryTrace"
      id = Column(String, primary_key=True)
      workspace_id = Column(String, ForeignKey("Workspace.id", ondelete="CASCADE"))
      api_key_id = Column(String, ForeignKey("ApiKey.id", ondelete="SET NULL"), nullable=True)
      provider = Column(String)
      latency_ms = Column(Float)
      created_at = Column(DateTime, default=datetime.utcnow)
      __table_args__ = (
          Index("idx_workspace_created", "workspace_id", "created_at"),
          Index("idx_apikey_created", "api_key_id", "created_at"),
      )
  ```
- **Data Flow:** Compiled by `prisma generate` into a type-safe database client (`@prisma/client`). When `prisma db push` or migrations run, this defines the physical tables and indexes in PostgreSQL or SQLite.

### [`apps/web/prisma/seed.ts`](file:///d:/LLM-Watchdog/apps/web/prisma/seed.ts)
- **What it does:** Database seeder script. Cleans prior data, creates a demo user (`Alex Chen`), an active workspace, production/staging API keys, alert rules (P95 latency, 429 rate limit, schema mismatch), and 85 realistic historical telemetry traces across OpenAI, Anthropic, Gemini, and Groq.
- **Python Equivalent:** A seed script using SQLAlchemy sessions:
  ```python
  # seed.py
  async def main():
      async with AsyncSession(engine) as session:
          user = User(email="alex.chen@ai-scale.io", name="Alex Chen")
          session.add(user)
          ...
          await session.commit()
  ```
- **Data Flow:** Executed via `pnpm --filter web db:seed`. Populates the database directly via Prisma Client to provide instant test data for the UI and verification tests.

---

## 3. Core Libraries & Infrastructure (`apps/web/lib/`)

### [`apps/web/lib/db.ts`](file:///d:/LLM-Watchdog/apps/web/lib/db.ts)
- **What it does:** Exports a singleton instance of `PrismaClient`. In development, it caches the client on Node's `globalThis` object to prevent hot-reloading from creating hundreds of orphaned database connections.
- **Python Equivalent:** A SQLAlchemy engine/sessionmaker singleton:
  ```python
  engine = create_async_engine(DATABASE_URL, pool_size=10, max_overflow=20)
  AsyncSessionLocal = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
  async def get_db():
      async with AsyncSessionLocal() as session:
          yield session
  ```
- **Data Flow:** Imported by every API route (`import { db } from '@/lib/db'`) to perform database queries.

### [`apps/web/lib/auth.ts`](file:///d:/LLM-Watchdog/apps/web/lib/auth.ts)
- **What it does:** Configures **NextAuth.js**. Defines the credentials authentication strategy (verifying user email and bcrypt-hashed password against the Prisma database) and signs JWT session tokens.
- **Python Equivalent:** FastAPI authentication dependency utilizing `passlib.context.CryptContext` (bcrypt) and `python-jose` for JWT encoding/decoding.
- **Data Flow:**
  1. User submits email/password to `/api/auth/callback/credentials`.
  2. `authorize()` verifies the bcrypt password hash against `db.user.findUnique()`.
  3. Upon success, returns user info which is serialized into an encrypted HTTP-only session cookie.

### [`apps/web/lib/workspace.ts`](file:///d:/LLM-Watchdog/apps/web/lib/workspace.ts)
- **What it does:** Provides `getAuthWorkspace()`. Reads the active user's session cookie, queries their workspace membership, and returns tenant identifiers (`workspaceId`, `workspaceName`). If a user lacks a workspace, it self-heals by creating one automatically.
- **Python Equivalent:** A FastAPI dependency injection function:
  ```python
  async def get_auth_workspace(
      current_user: User = Depends(get_current_user),
      db: AsyncSession = Depends(get_db)
  ) -> SessionWorkspace: ...
  ```
- **Data Flow:** Called at the start of all protected API routes (e.g., `/api/metrics`, `/api/traces`, `/api/keys`, `/api/alerts`) to ensure strict multi-tenant data isolation.

### [`apps/web/lib/api-keys.ts`](file:///d:/LLM-Watchdog/apps/web/lib/api-keys.ts)
- **What it does:** Generates cryptographically secure API keys prefixed with `saas_live_` using Node's `crypto.randomBytes(24)`, extracts a 16-character prefix for UI identification, and produces SHA-256 hashes for secure database storage.
- **Python Equivalent:**
  ```python
  import secrets, hashlib
  def generate_api_key():
      token = secrets.token_hex(24)
      raw_key = f"saas_live_{token}"
      prefix = raw_key[:16]
      hashed = hashlib.sha256(raw_key.encode()).hexdigest()
      return raw_key, prefix, hashed
  ```
- **Data Flow:** Used in `/api/keys` (when a user creates a new key) and `/api/v1/ingest` (to hash incoming bearer keys and lookup the workspace).

### [`apps/web/lib/alert-engine.ts`](file:///d:/LLM-Watchdog/apps/web/lib/alert-engine.ts)
- **What it does:** Core incident detection engine. Evaluates active alert rules (`STATUS_429`, `SCHEMA_FAILURE`, `LATENCY_P95`, `ERROR_RATE`) against recent traces within configured time windows, formats Slack Block Kit payloads, and dispatches webhook alerts.
- **Python Equivalent:** A background alert evaluator (e.g., Celery task or periodic `asyncio` task) querying recent records and sending requests via `httpx.post(webhook_url, json=payload)`.
- **Data Flow:**
  1. Triggered asynchronously by `/api/v1/ingest` after new traces are saved.
  2. Queries `db.alertRule.findMany({ where: { workspaceId, isEnabled: true } })`.
  3. Calculates actual metric values (e.g. counting 429 status codes in the last 300 seconds).
  4. If actual value >= threshold, dispatches `dispatchSlackAlert()` to Slack/Discord and updates `lastTriggered` on the rule to throttle subsequent alerts.

### [`apps/web/lib/utils.ts`](file:///d:/LLM-Watchdog/apps/web/lib/utils.ts)
- **What it does:** Helper functions for class name concatenation (`cn` with `clsx` + `tailwind-merge`) and formatting latency (`ms` vs `s`), token counts (`k`, `M`), and dollar costs (`$0.0004`).
- **Python Equivalent:** A `utils.py` module with formatting helpers (e.g., `def format_latency(ms: float) -> str:`).
- **Data Flow:** Imported by UI components and verification test scripts to present clean, readable metric strings.

---

## 4. Backend API Endpoints (`apps/web/app/api/`)

In Next.js App Router, every file named `route.ts` inside `app/api/<path>/` is an HTTP endpoint. Functions named `export async function GET()`, `POST()`, `DELETE()` correspond to HTTP verbs.

### [`apps/web/app/api/v1/ingest/route.ts`](file:///d:/LLM-Watchdog/apps/web/app/api/v1/ingest/route.ts)
- **What it does:** High-throughput public ingestion endpoint. Validates `Authorization: Bearer saas_live_...` or `x-api-key` headers, validates traces, batch-inserts traces via `db.telemetryTrace.createMany()`, and asynchronously triggers alert evaluation.
- **Python Equivalent:** A FastAPI route:
  ```python
  @router.post("/api/v1/ingest")
  async def ingest_traces(payload: IngestPayload, authorization: str = Header(...)): ...
  ```
- **Data Flow:** Receives JSON batch from `llm-watchdog`. Hashes key, looks up `workspaceId`, stores traces with `apiKeyId` and timestamps, invokes `evaluateWorkspaceAlerts()`, and returns `{ success: true, ingested: count }`.

### [`apps/web/app/api/traces/route.ts`](file:///d:/LLM-Watchdog/apps/web/app/api/traces/route.ts)
- **What it does:** Authenticated query endpoint for the Traces Explorer. Supports server-side pagination (`page`, `pageSize`), multi-provider filtering (`provider`, `model`, `statusCode`, `schemaValid`), and text search against prompts, responses, or error messages.
- **Python Equivalent:**
  ```python
  @router.get("/api/traces")
  async def get_traces(page: int = 1, pageSize: int = 25, provider: Optional[str] = None, ...): ...
  ```
- **Data Flow:** Called by the Traces Explorer UI (`apps/web/app/(dashboard)/dashboard/traces/page.tsx`) when users paginate, filter by provider, or search for prompt text.

### [`apps/web/app/api/metrics/route.ts`](file:///d:/LLM-Watchdog/apps/web/app/api/metrics/route.ts)
- **What it does:** Real-time analytics engine for the dashboard. Computes overall SLA aggregations (P50, P95, P99 latency percentiles, error rate, schema breach rate, total tokens, total spend), hourly time-series buckets for charts, and per-provider cost/latency breakdowns.
- **Python Equivalent:** A FastAPI route running SQL aggregation queries (`func.count()`, `func.sum()`, `func.percentile_cont()`).
- **Data Flow:** Called by the main Dashboard page (`/dashboard`) whenever the time window is changed (1h, 6h, 12h, 24h). Returns aggregated metric cards and time-series arrays for chart rendering.

### [`apps/web/app/api/keys/route.ts`](file:///d:/LLM-Watchdog/apps/web/app/api/keys/route.ts)
- **What it does:** Handles API key lifecycle for the authenticated workspace. Supports `GET` (list existing keys with prefix and last active timestamp), `POST` (generate and return a new `saas_live_...` key), and `DELETE` (revoke an API key).
- **Python Equivalent:** FastAPI CRUD endpoints (`@router.get("/api/keys")`, `@router.post("/api/keys")`, `@router.delete("/api/keys")`).
- **Data Flow:** The API Keys UI calls `GET` to display active keys, `POST` when clicking "Create New API Key" (displaying the raw key once to the user), and `DELETE` to revoke access.

### [`apps/web/app/api/alerts/route.ts`](file:///d:/LLM-Watchdog/apps/web/app/api/alerts/route.ts)
- **What it does:** CRUD handler for workspace alert rules. Allows creating, listing, updating (toggling enabled state), and deleting thresholds for P95 latency, 429 spikes, schema failures, and error rates.
- **Python Equivalent:** Standard REST endpoint managing `AlertRule` models.
- **Data Flow:** Interacted with by the Alerts page (`/dashboard/alerts`). Creates rules that `alert-engine.ts` evaluates during telemetry ingestion.

### [`apps/web/app/api/alerts/test/route.ts`](file:///d:/LLM-Watchdog/apps/web/app/api/alerts/test/route.ts)
- **What it does:** Test endpoint that fires a mock incident payload to a provided Slack/Discord/Webhook URL so users can verify their webhook connectivity before saving the rule.
- **Python Equivalent:** A webhook testing endpoint:
  ```python
  @router.post("/api/alerts/test")
  async def test_alert(payload: TestAlertPayload):
      res = await httpx.post(payload.webhook_url, json=sample_slack_payload)
      return {"success": res.is_success}
  ```
- **Data Flow:** Called when users click "Send Test Alert" on `/dashboard/alerts`.

### [`apps/web/app/api/auth/[...nextauth]/route.ts`](file:///d:/LLM-Watchdog/apps/web/app/api/auth/[...nextauth]/route.ts)
- **What it does:** NextAuth dynamic catch-all route. Handles all incoming authentication requests (`/api/auth/signin`, `/api/auth/signout`, `/api/auth/session`, `/api/auth/csrf`).
- **Python Equivalent:** Mounting an auth router (e.g. `app.include_router(auth_router, prefix="/api/auth")`).
- **Data Flow:** NextAuth internal router; receives login form posts, issues JWT cookies, and returns session data.

### [`apps/web/app/api/auth/register/route.ts`](file:///d:/LLM-Watchdog/apps/web/app/api/auth/register/route.ts)
- **What it does:** User registration endpoint. Validates email and password, hashes the password using `bcrypt.hash(password, 12)`, creates the `User` record, and automatically creates a personal `Workspace` and `WorkspaceMember` record with role `OWNER`.
- **Python Equivalent:** A registration endpoint:
  ```python
  @router.post("/api/auth/register")
  async def register_user(data: RegisterSchema, db: AsyncSession = Depends(get_db)): ...
  ```
- **Data Flow:** Called by the registration page (`/register`). On success, the user is redirected to `/login`.

### [`apps/web/app/api/simulator/send/route.ts`](file:///d:/LLM-Watchdog/apps/web/app/api/simulator/send/route.ts)
- **What it does:** Live telemetry simulator. Allows dashboard users to simulate scenarios (`NORMAL_FAST`, `LATENCY_SPIKE`, `RATE_LIMIT_429`, `SCHEMA_MISMATCH`) across OpenAI, Anthropic, or Groq with a single click, instantly inserting realistic traces into the database.
- **Python Equivalent:** A testing or debugging route creating mock database entries on demand.
- **Data Flow:** Called when users click simulation buttons in the header. Inserts a trace and immediately triggers alert evaluation.

### [`apps/web/app/api/webhooks/stripe/route.ts`](file:///d:/LLM-Watchdog/apps/web/app/api/webhooks/stripe/route.ts)
- **What it does:** Stripe webhook listener. Processes events like `checkout.session.completed` and `customer.subscription.deleted` to upgrade or downgrade a workspace's subscription tier (`PRO` vs `FREE`).
- **Python Equivalent:** A Stripe webhook endpoint using `stripe.Webhook.construct_event()`.
- **Data Flow:** Receives Stripe event payloads when automated billing is active; updates the `Workspace` table accordingly.

---

## 5. Frontend Dashboard & User Interface

### [`apps/web/middleware.ts`](file:///d:/LLM-Watchdog/apps/web/middleware.ts)
- **What it does:** Edge authentication middleware. Intercepts all requests matching `/dashboard/:path*` and redirects unauthenticated visitors to `/login`.
- **Python Equivalent:** An authentication middleware or dependency applied to all routes under `/dashboard`.
- **Data Flow:** Inspects the request cookies before any dashboard page or layout runs; if no valid JWT token exists, redirects with a `307 Temporary Redirect` to `/login`.

### [`apps/web/app/layout.tsx`](file:///d:/LLM-Watchdog/apps/web/app/layout.tsx)
- **What it does:** Root HTML layout for the entire application. Configures fonts, metadata tags (title, description), and wraps the application with `AuthProvider` (`NextAuth SessionProvider`).
- **Python Equivalent:** Base Jinja2 template (`base.html`) or root React layout in a Single Page App.
- **Data Flow:** Executes on every page request, providing global styling (`globals.css`) and authentication context to child components.

### [`apps/web/app/page.tsx`](file:///d:/LLM-Watchdog/apps/web/app/page.tsx)
- **What it does:** Public landing page for LLM Watchdog. Showcases hero metrics, SDK code snippets (OpenAI/Anthropic wrappers), interactive feature cards, pricing tiers, and direct links to `/login` and `/register`.
- **Python Equivalent:** Public marketing index route (`@app.get("/")`).
- **Data Flow:** Static/server-rendered page served to public visitors.

### [`apps/web/app/(auth)/login/page.tsx`](file:///d:/LLM-Watchdog/apps/web/app/%28auth%29/login/page.tsx) & [`register/page.tsx`](file:///d:/LLM-Watchdog/apps/web/app/%28auth%29/register/page.tsx)
- **What it does:** Authentication pages. Provide dark-mode forms for logging in via NextAuth credentials and registering new accounts with auto-workspace provisioning. Includes pre-filled demo account buttons for one-click evaluation.
- **Python Equivalent:** HTML login/register forms or React authentication views.
- **Data Flow:** Form submission calls `signIn('credentials')` (login) or `fetch('/api/auth/register')` (registration), establishing the session cookie and redirecting to `/dashboard`.

### [`apps/web/app/(dashboard)/layout.tsx`](file:///d:/LLM-Watchdog/apps/web/app/%28dashboard%29/layout.tsx)
- **What it does:** Shared layout for all dashboard pages. Renders the persistent left navigation `Sidebar` and provides a flexible container for inner pages.
- **Python Equivalent:** A dashboard master template including navigation and content blocks (`{% block content %}`).
- **Data Flow:** Wraps `/dashboard`, `/dashboard/traces`, `/dashboard/alerts`, `/dashboard/keys`, and `/dashboard/settings`.

### [`apps/web/app/(dashboard)/dashboard/page.tsx`](file:///d:/LLM-Watchdog/apps/web/app/%28dashboard%29/dashboard/page.tsx)
- **What it does:** Primary dashboard overview. Displays top-line SLA cards (P95/P99 latency, success rate, 429 rate limits, schema error count, monthly cost), time-series volume/latency charts, provider cost breakdowns, and live simulation controls.
- **Python Equivalent:** An analytics dashboard page fetching JSON metrics and rendering interactive visual charts.
- **Data Flow:** Runs `fetchMetrics()` on mount and whenever the user clicks time range buttons (`1h`, `6h`, `12h`, `24h`), populating the UI cards and Recharts SVGs.

### [`apps/web/app/(dashboard)/dashboard/traces/page.tsx`](file:///d:/LLM-Watchdog/apps/web/app/%28dashboard%29/dashboard/traces/page.tsx)
- **What it does:** Traces Explorer page. Provides a filterable table of every logged LLM request, color-coded HTTP status badges, latency indicators, and an interactive trace detail inspection modal showing full prompts, completions, and JSON schema error diffs.
- **Python Equivalent:** An admin table view with search filters, pagination controls, and a JSON detail modal.
- **Data Flow:** Reads search params and query state, calls `GET /api/traces`, and renders each row. Clicking a row opens `Modal` containing the raw JSON payloads and schema validation errors.

### [`apps/web/app/(dashboard)/dashboard/alerts/page.tsx`](file:///d:/LLM-Watchdog/apps/web/app/%28dashboard%29/dashboard/alerts/page.tsx)
- **What it does:** Alert Rules Management page. Displays configured alert rules, status toggles (enable/disable), rule creation modal (threshold, metric, time window, webhook URL), and "Test Webhook" trigger.
- **Python Equivalent:** An alert configuration interface managing alerting webhooks.
- **Data Flow:** Calls `GET /api/alerts` to load active rules; submittals call `POST /api/alerts` to persist new rules into the database.

### [`apps/web/app/(dashboard)/dashboard/keys/page.tsx`](file:///d:/LLM-Watchdog/apps/web/app/%28dashboard%29/dashboard/keys/page.tsx)
- **What it does:** API Keys Management page. Displays active API keys with masked prefixes, creation dates, and last used timestamps. Features a creation modal that generates a raw `saas_live_...` key and copyable SDK initialization snippet.
- **Python Equivalent:** An API key management interface.
- **Data Flow:** Fetches keys from `GET /api/keys`; creating a key sends `POST /api/keys`, displaying the secret key once before it is stored only as a hash.

### [`apps/web/app/(dashboard)/dashboard/settings/page.tsx`](file:///d:/LLM-Watchdog/apps/web/app/%28dashboard%29/dashboard/settings/page.tsx)
- **What it does:** Billing & Subscription Settings page. Detects whether Stripe is configured. If Stripe keys are omitted (standalone / self-hosted mode), it displays an informative notice and renders paid plan buttons as `'Coming Soon / Enterprise Request'` without breaking the application.
- **Python Equivalent:** A billing/subscription settings view with graceful fallback when external payment gateways are disabled.
- **Data Flow:** Checks environment flags (`NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`); adapts button behaviors and labels dynamically based on configuration.

---

## 6. Shared UI Components (`apps/web/components/`)

- [`apps/web/components/auth/auth-provider.tsx`](file:///d:/LLM-Watchdog/apps/web/components/auth/auth-provider.tsx): Client wrapper providing NextAuth's `SessionProvider` to the React tree.
- [`apps/web/components/dashboard/header.tsx`](file:///d:/LLM-Watchdog/apps/web/components/dashboard/header.tsx): Top navigation header displaying page title, subtitle, live telemetry simulator dropdown, and user profile badge.
- [`apps/web/components/dashboard/sidebar.tsx`](file:///d:/LLM-Watchdog/apps/web/components/dashboard/sidebar.tsx): Persistent navigation sidebar linking to Overview, Traces, Alerts, API Keys, and Billing Settings with active route indicators and sign-out action.
- [`apps/web/components/ui/button.tsx`](file:///d:/LLM-Watchdog/apps/web/components/ui/button.tsx): Versatile button component supporting variants (`primary`, `secondary`, `outline`, `danger`, `ghost`), loading spinners, and sizes.
- [`apps/web/components/ui/card.tsx`](file:///d:/LLM-Watchdog/apps/web/components/ui/card.tsx): Card container component (`Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`) with dark glassmorphism styling.
- [`apps/web/components/ui/badge.tsx`](file:///d:/LLM-Watchdog/apps/web/components/ui/badge.tsx): Color-coded status badge (`success`, `warning`, `danger`, `info`, `neutral`) used for HTTP status codes (200 OK, 429 Rate Limit, 500 Error).
- [`apps/web/components/ui/modal.tsx`](file:///d:/LLM-Watchdog/apps/web/components/ui/modal.tsx): Accessible dialog modal with backdrop blur and escape-key listener, used for trace inspections and API key generation.
- [`apps/web/components/ui/chart.tsx`](file:///d:/LLM-Watchdog/apps/web/components/ui/chart.tsx): Interactive SVG charts powered by Recharts (`LatencyChart`, `RequestVolumeChart`), rendering tail latency and invocation volume over time.

---

## 7. Verification & Automation Scripts (`apps/web/scripts/`)

### [`apps/web/scripts/test-db.ts`](file:///d:/LLM-Watchdog/apps/web/scripts/test-db.ts)
- **What it does:** Command-line database inspector. Connects via Prisma, verifies workspace and user records, aggregates traces, calculates P50/P95/P99 latency percentiles, computes total cost, and displays sample JSON schema errors.
- **Python Equivalent:** A standalone verification script (`python inspect_db.py`).
- **Data Flow:** Run via `pnpm run test:db`. Directly reads tables using `db.telemetryTrace.findMany()` to validate database integrity.

### [`apps/web/scripts/test-e2e-api.ts`](file:///d:/LLM-Watchdog/apps/web/scripts/test-e2e-api.ts)
- **What it does:** End-to-end integration test runner. Tests the running HTTP server by registering a test user, retrieving the API key, dispatching trace batches to `/api/v1/ingest`, testing bad key rejection (401), querying `/api/metrics`, and testing `/api/traces` filtering.
- **Python Equivalent:** An end-to-end test suite using `pytest` and `httpx.AsyncClient`.
- **Data Flow:** Dispatches actual HTTP requests against `http://localhost:3000` to verify the full network, database, and auth stack.

### [`apps/web/scripts/clear-traces.ts`](file:///d:/LLM-Watchdog/apps/web/scripts/clear-traces.ts)
- **What it does:** Database reset utility. Clears all historical `TelemetryTrace` rows while preserving workspaces, user accounts, API keys, and alert rules so developers can start clean without losing setup.
- **Python Equivalent:** `session.execute(delete(TelemetryTrace)); session.commit()`.
- **Data Flow:** Run via `pnpm run db:clear` to prepare a database for live production ingestion.

---

## 8. Configuration & Environment Files

- [`.env.production.example`](file:///d:/LLM-Watchdog/apps/web/.env.production.example): Clean production environment template documenting the essential variables: `DATABASE_URL` (PostgreSQL pooled connection string for Neon or Supabase) and `NEXTAUTH_SECRET`.
- [`apps/web/next.config.mjs`](file:///d:/LLM-Watchdog/apps/web/next.config.mjs): Next.js build configuration.
- [`apps/web/tailwind.config.ts`](file:///d:/LLM-Watchdog/apps/web/tailwind.config.ts): Tailwind CSS configuration defining dark theme color tokens (slate/zinc, indigo, emerald, rose).
- [`package.json`](file:///d:/LLM-Watchdog/package.json): Root monorepo workspace configuration coordinating `llm-watchdog` and `apps/web`.

---

## Summary Python Cheat-Sheet for this Repo

| When you want to... | Look in this file | Python Equivalent |
| :--- | :--- | :--- |
| **Change the Database Schema or Indexes** | [`apps/web/prisma/schema.prisma`](file:///d:/LLM-Watchdog/apps/web/prisma/schema.prisma) | Edit SQLAlchemy Models in `models.py` & run Alembic |
| **Modify Trace Ingestion Logic** | [`apps/web/app/api/v1/ingest/route.ts`](file:///d:/LLM-Watchdog/apps/web/app/api/v1/ingest/route.ts) | Edit `@app.post("/api/v1/ingest")` in FastAPI |
| **Change Alerting Rules or Slack Payloads** | [`apps/web/lib/alert-engine.ts`](file:///d:/LLM-Watchdog/apps/web/lib/alert-engine.ts) | Edit background alert worker in Python |
| **Update Client Wrapper Interception** | [`packages/sdk/src/wrappers/`](file:///d:/LLM-Watchdog/packages/sdk/src/wrappers/) | Edit Python client decorators / wrapper functions |
| **Tweak SLA Metrics / Percentiles** | [`apps/web/app/api/metrics/route.ts`](file:///d:/LLM-Watchdog/apps/web/app/api/metrics/route.ts) | Edit SQL analytics queries in FastAPI route |
| **Inspect Traces in the UI** | [`apps/web/app/(dashboard)/dashboard/traces/page.tsx`](file:///d:/LLM-Watchdog/apps/web/app/%28dashboard%29/dashboard/traces/page.tsx) | Edit frontend trace table template |

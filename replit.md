# Workflow Forge

An AI-native automation platform where users describe operational goals in plain language and the system autonomously designs, deploys, monitors, and repairs execution workflows.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Required env: `AI_INTEGRATIONS_OPENAI_BASE_URL` + `AI_INTEGRATIONS_OPENAI_API_KEY` — Replit AI proxy

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Wouter + TanStack Query + shadcn/ui + Tailwind v4
- API: Express 5 (artifacts/api-server)
- DB: PostgreSQL + Drizzle ORM
- AI: OpenAI via Replit AI Integrations (no user key needed)
- Validation: Zod (zod/v4), drizzle-zod
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth)
- `lib/db/src/schema/` — Drizzle table definitions (workflows, workflow_runs, connectors, agent_logs, repair_history, conversations, messages)
- `artifacts/api-server/src/routes/` — Express route handlers (workflows, runs, connectors, dashboard, agent, openai)
- `artifacts/api-server/src/lib/ai-planner.ts` — AI workflow planning + execution simulation + repair agent
- `artifacts/web/src/pages/` — React pages (Dashboard, Workflows, Runs, Connectors, Agent, AI chat)
- `lib/integrations-openai-ai-server/` — OpenAI server SDK wrapper
- `lib/integrations-openai-ai-react/` — OpenAI React hooks

## Architecture decisions

- **OpenAPI-first**: All API contracts defined in `lib/api-spec/openapi.yaml`. Orval generates both React Query hooks (frontend) and Zod schemas (backend validation).
- **AI-powered workflow creation**: When a workflow is created with a natural language intent, the AI planner calls GPT to generate a structured DAG automatically.
- **Simulated execution engine**: Workflows execute node-by-node with realistic timing and a small failure rate, enabling demo of the repair loop.
- **AI repair agent**: Failed runs trigger a GPT-powered repair agent that proposes patches and relaunches the workflow.
- **Streaming AI chat**: The `/api/agent/chat` and `/api/openai/conversations/:id/messages` endpoints stream SSE — consumed via raw fetch + ReadableStream on the client.

## Product

- **Dashboard**: Command center with live stats, activity feed, and repair history
- **Workflow Builder**: Create workflows by describing goals in plain language — AI generates the execution DAG
- **Visual DAG View**: Each workflow shows its node-edge graph with execution status per node
- **Run History**: Full audit trail of every execution with timing, errors, and node statuses
- **Connector Marketplace**: Manage integrations (HTTP, Stripe, Slack, PostgreSQL, S3, Email, Webhook) with live connectivity testing
- **AI Chat**: Streaming conversational interface for workflow planning and debugging

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Run codegen after every OpenAPI spec change: `pnpm --filter @workspace/api-spec run codegen`
- Zod schema names use `QueryParams` (not `Params`) for query parameters, and `Body` (not `Input`) for request bodies
- `@apply dark` is not valid in Tailwind v4 — use `dark:` variant prefix in JSX classes or `.dark` parent selector in CSS
- Workflow execution is simulated with ~5% per-node failure rate to showcase the repair loop

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details

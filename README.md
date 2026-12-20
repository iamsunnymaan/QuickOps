# QuickOps Ops Queue

Request triage and automatic assignment for the QuickOps operations team.

## Overview / business problem

QuickOps receives operational requests (API timeouts, broken layouts, failing exports, security reviews…) that need different skills. Three agents have different skills and a limited capacity (effort points). The coordinator needs to see every request, add new ones, automatically assign them to suitable agents, track remaining capacity, and understand why a request could not be assigned.

## Features

- Dashboard with summary cards (total / assigned / unassigned / capacity utilisation)
- Per-agent capacity cards with progress bars
- Request queue (table on desktop, cards on mobile) with combinable priority + assignment filters
- Create-request form with inline validation (client and server)
- **Run Assignment** button: deterministic engine, summary of newly assigned requests and reasons for the rest
- Loading states, success/error toasts, empty states, API-failure handling

## Tech stack

Next.js 15 (App Router + Route Handlers), React 19, TypeScript, Tailwind CSS 3, Prisma 6 + SQLite, Vitest, lucide-react icons.

## Prerequisites

Node.js 20+ and npm. No external services, accounts or API keys.

## Setup

```bash
npm install
cp .env.example .env          # DATABASE_URL="file:./dev.db"
npm run db:setup              # prisma generate + migrate deploy + seed
npm run dev                   # http://localhost:3000
```

| Task | Command |
| --- | --- |
| Apply migrations | `npm run db:migrate` |
| Seed (only if DB is empty) | `npm run db:seed` |
| Dev server | `npm run dev` |
| Production build / start | `npm run build` / `npm start` |
| Tests | `npm test` |
| Type check | `npx tsc --noEmit` |

The SQLite file lives at `prisma/dev.db`. The seed script does nothing if any agent or request already exists, so restarting never overwrites data. To start over, delete `prisma/dev.db` and run `npm run db:setup`.

## API

All responses are JSON: success `{ "data": ... }`, failure `{ "error": { "code", "message", "fields?" } }`.

| Endpoint | Description | Status codes |
| --- | --- | --- |
| `GET /api/agents` | Agents with `capacity`, `usedCapacity`, `remainingCapacity`, `skills[]` | 200 |
| `GET /api/requests` | All requests (queue order) with `status`, `assignedAgent`, `unassignedReason`, ISO-UTC `createdAt` | 200 |
| `POST /api/requests` | Create a request. Body: `title` (3-120 chars), `priority` (1/2/3), `skill` (api/ui/data/security), `effortPoints` (integer 1-5). ID and `createdAt` are server generated. | 201, 400 malformed JSON, 422 validation (`error.fields` has per-field messages) |
| `POST /api/assignments/run` | Runs the engine. Returns `newlyAssigned`, `assignments[]`, `unassigned[{requestId, reason}]`, `agents[]` (capacity after run) | 200, 500 |

## Design Notes

The quiet circuit remembers the queue.

**Data model.** `Agent(id, name, skills, capacity, createdAt, updatedAt)` and `Request(id, title, priority, skill, effortPoints, createdAt, assignedAgentId?, unassignedReason?, updatedAt)` with a relation `Request.assignedAgent -> Agent`. SQLite has no arrays, so skills are a comma-separated string parsed in one helper. Indexes: `assignedAgentId` (capacity sums) and `(priority, createdAt, id)` (queue order). Used capacity is **derived** from assigned requests rather than stored, so it can never drift out of sync.

**Assignment algorithm** (`src/lib/assignment-engine.ts`). A pure function `computeAssignments(agents, requests)` does the logic; `runAssignment` loads data, calls it and persists the result in a single Prisma transaction.
1. Only requests with no agent are considered; existing assignments are never touched.
2. They are sorted by priority asc, `createdAt` asc, then request ID asc (natural order, so R99 < R100).
3. For each request, agents with the skill are found; none -> `no_matching_skill`. Of those, agents with `remaining >= effort` are eligible; none -> `no_capacity`.
4. Among eligible agents choose the one with the most remaining capacity *after* the assignment; ties -> lowest agent ID. Its in-memory remaining capacity is reduced before the next request is processed.

**Capacity.** `remaining = total capacity - sum(effort of every request assigned to the agent)`, across all skills.

**Tie-breaking.** Agents are iterated in ID order and a candidate only replaces the current best if strictly better, so equal remaining capacity keeps the lowest ID. Example: R109 (data, 1 pt) leaves both Dev and Mira with 0 remaining, so Dev (A2) wins.

**Idempotency.** A second run finds no unassigned requests that fit, so it writes nothing: no double assignment, no double capacity use. Each assignment is an `updateMany ... where assignedAgentId is null`, so even overlapping runs cannot assign a request twice, and the whole run is one transaction (all or nothing). Unassigned reasons are refreshed on each run, and only written when they change.

**Assumptions.**
- Priority 1 is highest. Timestamps are stored and returned as UTC.
- A request that cannot be placed does not block later, smaller ones (that is how R104/R109 get assigned after R106/R108 fail).
- New request IDs are `R` + (highest numeric ID + 1), e.g. `R110`.
- Creating a request does not auto-assign; the coordinator runs assignment explicitly. Until then `unassignedReason` is null and the UI says "Not evaluated yet".
- **Brief discrepancy:** the brief's summary says "Mira: 3/3 used", but its own assignment table (and the rules) give Mira only R103 (2 pts), because R109 goes to Dev on the tie. The engine follows the rules and table, so Mira ends at **2/3** (Anika 4/4, Dev 5/5, 6 assigned, 3 unassigned).

**One improvement with more time.** Add a `RUN` audit table and per-request assignment history, plus a "why this agent?" explanation (candidate agents and their remaining capacity) shown in the UI, and optional reassignment/unassign actions.

## Known limitations

- No authentication, pagination, or editing/deleting requests (out of scope).
- SQLite single-writer: fine for this scale, not for heavy concurrency.
- Request ID generation relies on a unique-key retry rather than a sequence.

## Tests

`npm test` runs 26 Vitest tests: the pure engine (skill mismatch, capacity, selection, tie-break, priority/time ordering, idempotency), the engine against a real temporary SQLite DB with the supplied seed data (exact expected result, repeat runs), validation rules, and the route handlers (malformed JSON, 422 fields, 201 create, run twice).

## Screenshots

![Dashboard after running assignment](docs/dashboard-after-assignment.jpg)

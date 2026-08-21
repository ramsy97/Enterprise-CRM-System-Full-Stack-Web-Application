# Implementation Decisions

Key architectural and product decisions made while building Nexus CRM, with rationale.

## Backend

### 1. ValidationPipe transform requires real DTO classes
NestJS only applies `ValidationPipe` transformation when the route parameter's metatype is a class. Inline intersection types like:

```ts
@Query() query: PaginationDto & { status?: string }
```

bypass transformation entirely — `page`/`limit` arrive as raw strings, crashing Prisma (`take: "10"`). **Rule:** every list endpoint gets a dedicated query DTO class extending `PaginationDto` (see `src/{quotations,tickets,activities,campaigns}/dto/query-*.dto.ts`).

### 2. Permission case normalization
The seed stores permission actions uppercase (`VIEW`, `CREATE`) per the PRD's matrix, while decorators use lowercase (`@Permissions('quotations:view')`). Rather than pick one case everywhere, both the guard (`permissions.guard.ts`) and the profile mapping in `auth.service.ts` normalize to lowercase. Enforcement is therefore case-insensitive by construction.

### 3. Quotation pricing is server-authoritative
`CreateQuotationDto.unitPrice` is optional/deprecated. The service resolves each line item against the active product catalog (`resolveProducts`) and computes all totals server-side (`calculateTotals`): item subtotal → item discount → item tax; quote-level discount applies pre-tax. This prevents price tampering via the API and eliminated a NaN bug where the frontend sent no prices.

### 4. Approval workflow
- Threshold read from `SystemSetting.quotation_discount_approval_threshold` (`{ percent: 10 }`), defaulting to 10 if missing.
- Submitting a quote with discount > threshold → `PENDING_APPROVAL`; otherwise straight to `APPROVED`.
- The quotation owner can never approve their own quote (403).
- Approve/reject require a non-empty `comments` field (`ApprovalActionDto`) — the approval trail is mandatory.
- Lifecycle: DRAFT → PENDING_APPROVAL → APPROVED → SENT → ACCEPTED / REJECTED, with cancellable states restricted accordingly.

### 5. Ticket SLA state machine
Windows: CRITICAL 4h, HIGH 8h, MEDIUM 24h, LOW 72h from creation. Status computed on read and lazily persisted:
- RESOLVED/CLOSED → `RESOLVED`
- past deadline → `BREACHED`
- >80% of window elapsed → `AT_RISK`
- else `ON_TRACK`

A scheduler also sweeps for breaches to fire notifications once per ticket.

### 6. Refresh token rotation
Refresh tokens are stored SHA-256 hashed; refresh deletes the old row and issues a new pair (single-use tokens). Logout deletes by hash. Access tokens are short-lived (15m).

### 7. Raw SQL in reports
`reports.service.ts` uses `$queryRaw` with `Prisma.sql` fragments (`Prisma.empty` for absent filters). Aggregates are cast `::float` / `::int` because Prisma returns Postgres `bigint`/`numeric` as JS `BigInt`, which fails JSON serialization.

### 8. Stale Prisma client gotcha
After `prisma generate`, the running NestJS watch process keeps serving the old client until restarted. Kill node processes and restart `start:dev` after any schema change.

## Frontend

### 9. Stack choices
Next.js 15 App Router + React 19 + Tailwind 3 (not shadcn/RHF/Zod) — the design system is fully token-driven, so a small hand-rolled UI kit (`src/components/ui/*`) mapped directly onto Tailwind config tokens was faster and lighter than pulling in component libraries. TanStack Query handles server state; Zustand holds only auth/session state (persisted as `nexus-auth`).

### 10. API client
Axios instance with a single-flight refresh interceptor: on 401, one shared `refreshPromise` rotates the token while concurrent requests queue behind it; failures during refresh force logout. List responses are consumed as `{ data, meta: { page, totalPages, total } }`.

### 11. Auth gating
`(app)/layout.tsx` wraps pages in an `AuthGate` client component that redirects unauthenticated users to `/login`. Sidebar navigation is filtered by the user's flattened permission list (`can('module:action')`), so users only see modules they can access. `/login` wraps its form in `<Suspense>` because it reads `?next=` via `useSearchParams` (required for static prerender).

### 12. Design system encoding
Kinetic Enterprise tokens live in `tailwind.config.ts`: primary `#3525cd`, surface/on-surface color ramps, typography scale (`page-title`, `section-header`, `body-*`, `label`, `caption`, `tabular`), spacing scale including `sidebar-expanded: 240px`. Icons are Material Symbols via Google Fonts. Currency formatting uses IDR (`formatIDR` compact / `formatIDRFull`).

### 13. Role-based dashboard
One `/dashboard` page renders four variants keyed off the user's role (management, sales, marketing, customer_service), matching the PRD's requirement that each persona lands on relevant KPIs rather than a generic overview.

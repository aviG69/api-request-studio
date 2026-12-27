# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**API Request Studio** — A Postman/Insomnia alternative built as a modern web application.

- **Stack**: Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS 4 + shadcn/ui components
- **Database**: PostgreSQL via Prisma ORM (Supabase for production, local/Neon for dev)
- **Auth**: NextAuth.js v5 (beta) with GitHub + Credentials providers
- **Real-time**: Socket.io for team collaboration
- **Deployment**: Vercel (native Next.js support)

---

## Progress Tracker

### ✅ Completed (Milestone 1: Foundation)
- [x] Next.js 15 + TypeScript + Tailwind 4 + shadcn/ui init
- [x] Prisma schema + PostgreSQL (Neon) + migrations
- [x] NextAuth.js v5 (GitHub + Credentials providers)
- [x] ESLint
- [x] Deploy to Vercel (preview works)

### ✅ Completed (Milestone 2: Auth & Workspace)
- [x] Sign in/up pages + protected routes
- [x] Workspace CRUD + slug routing
- [x] Member invitations + roles
- [x] Dashboard layout (sidebar, header)
- [x] Dashboard routes: `/settings`, `/w/[workspaceSlug]`, `/w/[workspaceSlug]/collection/[id]`, `/w/[workspaceSlug]/request/[id]`
- [x] Theme provider (dark/light/system)
- [x] Prisma schema for all models

### ✅ Completed (Milestone 3: Collections & Requests)
- [x] Middleware for route protection
- [x] .env.example file
- [x] Landing page
- [x] Collection CRUD API routes
- [x] Request CRUD API routes
- [x] Request builder UI (all tabs: Params, Auth, Headers, Body, Scripts)
- [x] Variable interpolation engine ({{var}} resolution across scopes)
- [x] Code generation (11 targets: cURL, Fetch, Axios, Node.js, Python, Go, Java, C#, Rust, Swift, PowerShell)
- [x] Import/Export (Postman, OpenAPI 3.0/3.1, HAR, cURL)

### ✅ Completed (Milestone 4: Request Execution)
- [x] Request execution API route (with timing breakdown, history auto-save)
- [x] Auth pages build fix (force-dynamic, client-side searchParams)
- [x] Auth pages styled to match homepage theme (shadcn/ui Card/Button/Input/Label)
- [x] Input text visibility fix (added text-foreground/caret-foreground to Input/Textarea)
- [x] Registration fix: callbackUrl Zod validation (was rejecting "/" as invalid URL)
- [x] Signup auto sign-in: try/catch with fallback redirect to signin page

### 🔄 In Progress (Milestone 5: Response Viewer)
- [x] Response viewer UI polish (components exist, needs refinement) — `` replaced with `next/image` (unoptimized) for blob URLs
- [ ] Response timing display
- **Milestone 6**: History & Search (Week 7)
- **Milestone 7**: Real-time Collaboration (Week 8)
- **Milestone 9**: Polish (Week 10-11)
- **Milestone 10**: Launch Prep (Week 12)

---

## Commands

### Development
```bash
npm run dev          # Start development server (Turbopack)
npm run build        # Production build
npm run start        # Run production server
npm run lint         # Run ESLint
```

### Database (Prisma)
```bash
npm run db:generate  # Generate Prisma Client
npm run db:push      # Push schema changes to DB (dev)
npm run db:migrate   # Create and apply migrations
npm run db:studio    # Open Prisma Studio GUI
```

### Setup
```bash
npm install --legacy-peer-deps  # Install dependencies (use legacy peer deps for React 19 compat)
```

> **Note**: Use `--legacy-peer-deps` flag due to React 19 peer dependency conflicts with some packages (e.g., next-themes).

---

## Architecture

### Project Structure
```
src/
├── app/                    # Next.js App Router pages
│   ├── auth/              # Auth pages (signin, signup, error)
│   ├── (dashboard)/       # Protected dashboard routes
│   │   ├── w/[workspaceSlug]/  # Workspace-scoped routes
│   │   │   ├── collection/[id]/   # Collection view
│   │   │   ├── request/[id]/      # Request builder
│   │   │   ├── history/           # Request history
│   │   │   ├── environments/      # Environment management
│   │   │   └── settings/          # Workspace settings
│   │   └── settings/              # User settings
│   ├── api/               # API routes
│   │   ├── auth/[...nextauth]/    # NextAuth.js
│   │   ├── auth/register/         # User registration
│   │   ├── collections/           # Collection CRUD
│   │   ├── requests/              # Request CRUD + execute
│   │   ├── history/               # History CRUD
│   │   ├── environments/          # Environment CRUD
│   │   ├── workspaces/            # Workspace CRUD + invites
│   │   ├── codegen/               # Code generation
│   │   ├── import/                # Import handlers
│   │   ├── export/                # Export handlers
│   │   └── websocket/             # Socket.io upgrade
│   ├── globals.css        # Tailwind imports + global styles
│   ├── layout.tsx         # Root layout with providers
│   └── page.tsx           # Landing page
├── components/            # React components
│   ├── ui/               # shadcn/ui base components
│   ├── request-builder/  # Request builder tabs & editors
│   ├── response-viewer/  # Response tabs (pretty/raw/preview/table)
│   ├── sidebar/          # Collection tree, history, env selector
│   ├── header/           # Workspace switcher, search, user menu
│   ├── modals/           # Dialogs (create, import, codegen, etc.)
│   └── providers/        # Theme, Auth, Query, Socket providers
├── lib/                   # Utilities & config
│   ├── auth.ts           # NextAuth.js config
│   ├── prisma.ts         # Prisma client singleton
│   ├── utils.ts          # cn(), helpers
│   ├── socket.ts         # Socket.io client/server
│   ├── variable-interpolation.ts  # {{var}} resolution
│   ├── code-generation.ts # Code gen for 10+ targets
│   └── import-export.ts  # Postman/OpenAPI/HAR/cURL parsers
├── hooks/                 # Custom React hooks
│   ├── use-request-execution.ts
│   ├── use-collections.ts
│   ├── use-websocket.ts
│   └── use-keyboard-shortcuts.ts
├── types/                 # TypeScript types
│   ├── request.ts
│   ├── collection.ts
│   ├── workspace.ts
│   └── api.ts
└── styles/                # Additional styles (if needed)
```

### Key Architectural Decisions

1. **Server Components First**: Use React Server Components by default; Client Components only for interactivity
2. **tRPC-like API**: Type-safe API routes with Zod validation (no separate tRPC dependency)
3. **Prisma Singleton**: Single Prisma client instance via `lib/prisma.ts`
4. **Optimistic Updates**: React Query for server state + optimistic UI updates
5. **WebSocket Separation**: Socket.io runs on separate `/api/websocket` route (Vercel doesn't support WS natively, use Pusher/Ably for production)

---

## Database Schema (Prisma)

Key models from `prisma/schema.prisma`:

- **User/Account/Session/VerificationToken** — NextAuth.js auth models
- **Workspace/WorkspaceMember/Invitation** — Multi-tenant workspaces with roles (ADMIN/EDITOR/VIEWER)
- **Collection/Request** — Hierarchical collections (folders + requests) with ordering
- **Environment/EnvironmentVariable** — Environment variables with DEFAULT/SECRET types
- **CollectionVariable** — Collection-scoped variables
- **RequestHistory** — Auto-saved request executions with full request/response capture

Run `npm run db:studio` to explore the schema visually.

---

## Development Workflow

### Adding a New Feature
1. Define Zod schema in `lib/validations/` (or inline in API route)
2. Create API route in `src/app/api/` with proper error handling
3. Add React Query hooks in `hooks/`
4. Build UI components in `components/`
5. Add route/page in `src/app/`
6. Update sidebar navigation if needed

### Database Changes
1. Edit `prisma/schema.prisma`
2. Run `npm run db:migrate` (creates migration file)
3. Run `npm run db:generate` (updates Prisma Client types)

### Real-time Features
- Client: `hooks/use-websocket.ts` connects to Socket.io
- Server: `src/app/api/websocket/route.ts` handles upgrade
- Events: `collection:update`, `request:update`, `presence:join/leave`, `cursor:move`

---

## Important Files

| File | Purpose |
|------|---------|
| `prisma/schema.prisma` | Database schema |
| `lib/auth.ts` | NextAuth.js configuration |
| `lib/prisma.ts` | Prisma client singleton |
| `lib/utils.ts` | cn() utility |
| `lib/variable-interpolation.ts` | `{{variable}}` resolution logic |
| `lib/code-generation.ts` | Code generation for 10+ targets |
| `lib/import-export.ts` | Postman/OpenAPI/HAR/cURL parsers |
| `components/providers/*` | Theme, Auth, Query, Socket providers |
| `middleware.ts` | Auth protection (created) |

---

## Testing Strategy

```bash
# Unit/Integration tests
npm run test         # Vitest (when configured)

# E2E tests
npm run test:e2e     # Playwright (when configured)
```

### Test Structure
- `__tests__/unit/` — Pure functions (variable interpolation, code gen, parsers)
- `__tests__/integration/` — API routes with test DB
- `__tests__/e2e/` — Playwright flows (auth, request execution, collaboration)

---

## Deployment

### Vercel (Recommended)
1. Connect GitHub repo to Vercel
2. Add environment variables:
   - `DATABASE_URL` — PostgreSQL connection string (Neon/Vercel Postgres)
   - `NEXTAUTH_SECRET` — `openssl rand -base64 32`
   - `NEXTAUTH_URL` — Production URL
   - `GITHUB_CLIENT_ID/SECRET` — GitHub OAuth app
   - `EMAIL_SERVER_*` — SMTP for magic links (Resend/SendGrid)
   - `PUSHER_*` — For WebSocket in production (optional)
3. Deploy — preview deployments on every PR

### Database
- **Dev**: Local PostgreSQL or Supabase (via `DATABASE_URL` in `.env`)
- **Prod**: Supabase Postgres (provisioned via Vercel Marketplace: `supabase-aqua-envelope`)
- Run migrations: `npx prisma db push` (dev) or `npx prisma migrate deploy` (production build step)
- Connection string: use `POSTGRES_PRISMA_URL` (pooled, port 6543) as `DATABASE_URL` for Prisma + Vercel Functions

---

## Common Issues

### Windows npm ENOTEMPTY Errors
```bash
# If npm install fails with directory locking:
npm cache clean --force
rm -rf node_modules package-lock.json
npm install --legacy-peer-deps
```

### Prisma Client Not Generated
```bash
npx prisma generate
# Or if binary missing:
node node_modules/.bin/prisma generate
```

### React 19 Peer Dependency Conflicts
Always use `--legacy-peer-deps` when installing new packages.

### Tailwind CSS v4
- Uses `@import "tailwindcss"` in globals.css (not @tailwind directives)
- Config via CSS variables, not tailwind.config.js
- See `globals.css` for theme customization

### Session persistence after sign-in (Credentials provider)
If signing in works but the app "forgets" the user (`/api/auth/session` returns `null`, homepage stays unauthenticated), the cause is a session-strategy mismatch:

- `@auth/prisma-adapter` forces `session.strategy = "database"` by default, which looks sessions up in the DB `Session` table.
- The **Credentials provider always issues JWT tokens**, so a DB-backed session strategy can never find the session → sign-in appears to succeed but `useSession()` returns `null`.

**Fix** (in `src/lib/auth.ts`): explicitly set JWT sessions and map `id`/`sub` through the callbacks:

```ts
session: { strategy: 'jwt' },
callbacks: {
  async jwt({ token, user }) {
    if (user) token.id = user.id
    return token
  },
  async session({ session, token }) {
    if (session.user) session.user.id = token.sub as string
    return session
  },
},
```

`pages: { signIn: '/auth/signin', error: '/auth/error' }` and `trustHost: true` are also required for the Credentials provider and production callback URLs.

#### Auth setup bugs & known issues

1. **Credentials provider + PrismaAdapter session mismatch** — Always set `session.strategy = 'jwt'` with Credentials; otherwise sessions never resolve and sign-in appears to succeed but `useSession()` returns `null`.

2. **Next.js 16 `searchParams` is a Promise** — Auth pages must use `export const dynamic = 'force-dynamic'` and `await searchParams` (see `src/app/auth/signin/page.tsx` and `src/app/auth/signup/page.tsx`). Without this, pages statically prerender and `callbackUrl` is `undefined`, causing 404/notFound on production.

3. **`dih-henna.vercel.app` alias keeps being re-added** — Every `vercel --prod` re-aliases `dih-henna.vercel.app` to the production deployment even after removal. Must manually remove with `vercel alias rm dih-henna.vercel.app --scope avig69s-projects --confirm-name dih-henna.vercel.app` after each production deploy if you want only `api-request-studio.vercel.app`.

4. **Environment variables empty on production** — `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, and `DATABASE_URL` were all empty strings on production (`prj_W9McC59zT9lbIFZ8P4Drcrko9h08`), which breaks sign-in/signup/session entirely. Verify with `vercel env pull` before deploying.

5. **`.env.local` shows `[SENSITIVE]` for pulled secrets** — `vercel env pull` masks sensitive values as `[SENSITIVE]`. Manually fill in `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, and `DATABASE_URL` from the Vercel dashboard if local development needs them.

---

## Environment Variables

Create `.env` from `.env.example`:

```env
DATABASE_URL="postgresql://..."          # Supabase pooled connection (POSTGRES_PRISMA_URL)
NEXTAUTH_SECRET="..."
NEXTAUTH_URL="http://localhost:3000"
GITHUB_CLIENT_ID="..."
GITHUB_CLIENT_SECRET="..."
EMAIL_SERVER_HOST="smtp.resend.com"
EMAIL_SERVER_PORT="465"
EMAIL_SERVER_USER="resend"
EMAIL_SERVER_PASSWORD="..."
EMAIL_FROM="noreply@yourdomain.com"

# Supabase (auto-provisioned via Vercel Marketplace)
NEXT_PUBLIC_SUPABASE_URL="https://<project-ref>.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="..."
SUPABASE_SERVICE_ROLE_KEY="..."
```

---

## Vercel Deployment — Known Issues

The project is deployed to Vercel at `https://api-request-studio.vercel.app`.

### Auto-deploy
Vercel is connected to the GitHub repo (`aviG69/api-request-studio`). Pushing to `master` triggers an automatic production deployment — no manual `vercel deploy` needed.

### Production URL
`https://api-request-studio.vercel.app` is the sole production alias. The old `dih-henna.vercel.app` domain has been removed. Note: running `vercel --prod` manually can re-add it; remove it again with `vercel alias rm dih-henna.vercel.app --scope avig69s-projects --confirm-name dih-henna.vercel.app`.

### Sign up / sign in on production
Auth works at `https://api-request-studio.vercel.app/auth/signin` and `/auth/signup` with email/password (Credentials provider). Environment variables on Vercel are set:
- `DATABASE_URL` — Supabase pooled connection string ✅
- `NEXTAUTH_URL` — `https://api-request-studio.vercel.app` ✅
- `NEXTAUTH_SECRET` — Random signing key ✅

GitHub OAuth (`GITHUB_CLIENT_ID`/`SECRET`) and SMTP email (`EMAIL_SERVER_*`) are optional — not needed for app-level email/password sign-in.

**Note:** NextAuth `pages.signIn` is set to `/auth/signin` (matching the actual route). Auth pages live in `src/app/auth/` (not a route group), so URLs are `/auth/signin`, `/auth/signup`, `/auth/error`.

### Deployment Protection
SSO protection is enabled (`ssoProtection`, deployment type `all_except_custom_domains`). This means:
- **Custom domain** (`api-request-studio.vercel.app`) is **public** — no protection.
- **Preview/deployment URLs** (`api-request-studio-*.avig69s-projects.vercel.app`) are **SSO-protected** — unauthenticated access is blocked.

To make preview deployments public too, disable SSO protection in the Vercel dashboard (Project Settings → Protection) or via the Vercel CLI.

## Resources

- **Next.js 16 Docs**: https://nextjs.org/docs
- **Prisma Docs**: https://www.prisma.io/docs
- **NextAuth v5**: https://next-auth.js.org/getting-started/introduction
- **shadcn/ui**: https://ui.shadcn.com
- **Tailwind CSS v4**: https://tailwindcss.com/docs
- **Socket.io**: https://socket.io/docs/v4
# API Request Studio

<div align="center">

[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-06B6D4?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?style=for-the-badge&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![NextAuth.js](https://img.shields.io/badge/NextAuth-v5-000000?style=for-the-badge&logo=auth0&logoColor=white)](https://next-auth.js.org/)

**A modern, open-source Postman/Insomnia alternative for building, testing, and collaborating on APIs.**

[Live Demo](https://api-studio.vercel.app) • [Documentation](#documentation) • [API Reference](#api-reference)

</div>

---

## ✨ Features

### 🚀 Request Builder
- **HTTP Methods**: GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS
- **URL Input** with `{{variable}}` interpolation across scopes
- **Headers**: Key-value editor with presets and auto-complete
- **Query Parameters**: Editable key-value pairs with enable/disable toggles
- **Body Types**: JSON (with Monaco editor), Form Data, URL-Encoded, Raw, Binary, GraphQL
- **Auth Helpers**: Bearer Token, Basic Auth, API Key, OAuth 2.0, Digest Auth
- **Request Settings**: Timeout, follow redirects, SSL verification, proxy

### 📊 Response Viewer
- **Status Badges**: Color-coded (2xx green, 3xx blue, 4xx orange, 5xx red)
- **Timing Breakdown**: DNS, TCP, TLS, TTFB, download phases
- **Body Views**: Pretty JSON (collapsible tree), Raw, HTML Preview, Table (auto-detect arrays)
- **Response Headers**: Searchable, filterable table
- **Save Response**: Add to history, export

### 📁 Collections & Workspaces
- **Hierarchy**: Collection → Folder → Request (nested folders supported)
- **Drag & Drop**: Reorder requests and folders
- **Collection Variables**: Scoped variables with environments
- **Multi-tenancy**: Workspaces with role-based access (Admin, Editor, Viewer)
- **Member Invitations**: Email invites with role assignment

### 🌍 Environments
- **Variable Scopes**: Global → Environment → Collection → Request
- **Variable Types**: Default, Secret (masked), Current Value (ephemeral)
- **Quick Switch**: Dropdown in header with keyboard shortcut
- **Import/Export**: JSON, Postman format

### 📜 History
- **Auto-save**: Every executed request with full request/response capture
- **Group by**: Date, Collection, Domain
- **Full-text Search**: Across URL, headers, body
- **Re-run**: One-click re-execute from history

### 🔌 Code Generation
Generate code snippets for **11 targets**:
cURL • Fetch (JS) • Axios • Node.js • Python (requests) • Go • Java (OkHttp) • C# • Rust (reqwest) • Swift • PowerShell

### 📤 Import / Export
**Import**: Postman Collection v2.1, OpenAPI 3.0/3.1, Swagger 2.0, HAR, cURL, Insomnia  
**Export**: Postman Collection, OpenAPI 3.1, HAR

### 👥 Real-time Collaboration (Roadmap)
- WebSocket sync for live presence and cursor positions
- Optimistic updates with conflict resolution
- Offline-first with sync on reconnect

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router) |
| UI Library | React 19 |
| Language | TypeScript 5 |
| Styling | Tailwind CSS 4 |
| Components | shadcn/ui + Radix UI |
| Database | PostgreSQL via Prisma ORM |
| Auth | NextAuth.js v5 (GitHub + Credentials) |
| State | TanStack Query v5 |
| Forms | React Hook Form + Zod |
| Editor | Monaco Editor |
| Icons | Lucide React |
| Notifications | Sonner |
| Deployment | Vercel |

---

## 📦 Quick Start

### Prerequisites
- Node.js 20+
- PostgreSQL database (Neon, Vercel Postgres, or local)

### Installation

```bash
# Clone the repository
git clone https://github.com/aviG69/api-request-studio.git
cd api-request-studio

# Install dependencies
npm install --legacy-peer-deps

# Set up environment variables
cp .env.example .env
# Edit .env with your database URL and auth secrets

# Generate Prisma Client
npm run db:generate

# Push schema to database
npm run db:push

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

### Environment Variables

Create a `.env` file based on `.env.example`:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/api_request_studio"
NEXTAUTH_SECRET="openssl rand -base64 32"
NEXTAUTH_URL="http://localhost:3000"
GITHUB_CLIENT_ID="your_github_oauth_client_id"
GITHUB_CLIENT_SECRET="your_github_oauth_client_secret"
EMAIL_SERVER_HOST="smtp.resend.com"
EMAIL_SERVER_PORT="465"
EMAIL_SERVER_USER="resend"
EMAIL_SERVER_PASSWORD="your_email_password"
EMAIL_FROM="noreply@yourdomain.com"
```

---

## 📁 Project Structure

```
api-request-studio/
├── prisma/
│   └── schema.prisma          # Database schema
├── src/
│   ├── app/                   # Next.js App Router
│   │   ├── (auth)/            # Auth routes (signin, signup, callback, error)
│   │   ├── (dashboard)/       # Protected dashboard routes
│   │   │   ├── w/[workspaceSlug]/   # Workspace-scoped routes
│   │   │   ├── api/           # API routes (collections, requests, etc.)
│   │   │   └── layout.tsx     # Dashboard layout
│   │   ├── layout.tsx         # Root layout with providers
│   │   └── page.tsx           # Landing page
│   ├── components/            # React components
│   │   ├── ui/                # shadcn/ui base components
│   │   ├── request-builder/   # Request builder tabs & editors
│   │   ├── response-viewer/   # Response tabs (pretty/raw/preview/table)
│   │   ├── sidebar/           # Collection tree, history, env selector
│   │   ├── header/            # Workspace switcher, search, user menu
│   │   └── providers/         # Theme, Auth, Query providers
│   ├── lib/                   # Utilities & config
│   │   ├── auth.ts            # NextAuth.js configuration
│   │   ├── prisma.ts          # Prisma client singleton
│   │   ├── utils.ts           # cn() helper
│   │   ├── variable-interpolation.ts   # {{var}} resolution engine
│   │   ├── code-generation.ts          # Code gen for 11 targets
│   │   └── import-export.ts            # Postman/OpenAPI/HAR/cURL parsers
│   ├── hooks/                 # Custom React hooks
│   ├── types/                 # TypeScript type definitions
│   └── styles/                # Additional styles
├── middleware.ts              # Route protection
├── postcss.config.mjs         # Tailwind CSS v4 config
├── next.config.ts             # Next.js configuration
├── tailwind.config.ts         # Tailwind configuration
├── tsconfig.json              # TypeScript configuration
├── package.json               # Dependencies & scripts
└── .env.example               # Environment variables template
```

---

## 🗄️ Database Schema

Key models (Prisma):

- **User / Account / Session / VerificationToken** — NextAuth.js auth models
- **Workspace / WorkspaceMember / Invitation** — Multi-tenant workspaces with roles
- **Collection / Request** — Hierarchical collections with ordering
- **Environment / EnvironmentVariable** — Environment variables with DEFAULT/SECRET types
- **CollectionVariable** — Collection-scoped variables
- **RequestHistory** — Auto-saved request executions with timing

Run `npm run db:studio` to explore the schema visually with Prisma Studio.

---

## 📚 Documentation

### Available Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development server (Turbopack) |
| `npm run build` | Production build |
| `npm run start` | Run production server |
| `npm run lint` | Run ESLint |
| `npm run db:generate` | Generate Prisma Client |
| `npm run db:push` | Push schema changes to DB (dev) |
| `npm run db:migrate` | Create and apply migrations |
| `npm run db:studio` | Open Prisma Studio GUI |

### Variable Interpolation

Use `{{variableName}}` in URLs, headers, and body fields. Variables resolve in this order:
1. **Request** variables
2. **Collection** variables
3. **Environment** variables
4. **Global** variables

Example: `https://api.{{env}}/users/{{userId}}`

### Code Generation Targets

```
curl, fetch, axios, node, python, go, java, csharp, rust, swift, powershell
```

### Import / Export Formats

| Format | Import | Export |
|--------|--------|--------|
| Postman Collection v2.1 | ✅ | ✅ |
| OpenAPI 3.0 / 3.1 | ✅ | ✅ |
| Swagger 2.0 | ✅ | ❌ |
| HAR | ✅ | ✅ |
| cURL | ✅ | ❌ |

---

## 🚀 Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Connect your repository to [Vercel](https://vercel.com)
3. Add the environment variables from `.env.example`
4. Deploy — preview deployments on every PR

### Database (Production)

- **Neon** / **Vercel Postgres** / **Supabase** — Recommended for serverless
- Run migrations: `npx prisma migrate deploy`

---

## 🤝 Contributing

Contributions are welcome! Please read our contributing guidelines before submitting PRs.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

- [Postman](https://www.postman.com/) — Inspiration for the API client concept
- [Insomnia](https://insomnia.rest/) — UI/UX inspiration
- [shadcn/ui](https://ui.shadcn.com/) — Component primitives
- [Next.js](https://nextjs.org/) — Framework
- [Prisma](https://www.prisma.io/) — Database ORM

---

<div align="center">

**Built with ❤️ by the API Request Studio team**

[★ Star this repo](https://github.com/aviG69/api-request-studio/stargazers) • [🍴 Fork it](https://github.com/aviG69/api-request-studio/fork) • [🐛 Report Bug](https://github.com/aviG69/api-request-studio/issues)

</div>
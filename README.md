<div align="center">
  <img src="public/logo.svg" alt="Markflare logo" width="220" />
  <h1>Markflare</h1>

  <a href="README.md"><img src="https://img.shields.io/badge/English-F38020?style=for-the-badge" alt="English" /></a>
  <a href="README.es.md"><img src="https://img.shields.io/badge/Espa%C3%B1ol-404040?style=for-the-badge" alt="Español" /></a>
  <a href="README.pt-BR.md"><img src="https://img.shields.io/badge/Portugu%C3%AAs-404040?style=for-the-badge" alt="Português" /></a>
</div>

<div align="center">

A self-hosted, block-based note-taking workspace that runs entirely on **Cloudflare**.

</div>

Pages with nested subpages, to-do lists, code blocks, tables, public share links, image
and file uploads, and an interface in English, Spanish and Portuguese.

> **Installing it with an AI agent?** Ask it to read [`AGENTS.md`](AGENTS.md) and follow it: it covers
> the local install and the Cloudflare deploy step by step.

---

## What you get

- **Block editor** — type `/` for a command menu: headings, lists, to-dos, code, math,
  tables, quotes, callouts, images, files, subpages, web bookmarks and embeds (YouTube,
  Vimeo, Loom, Figma, Google Maps, CodePen, Spotify).
- **Nested pages** — a page can hold subpages, and deleting a page cascades to them.
- **Drag & drop** — move blocks around, nest them by dropping in the middle, and drop an
  image or document straight into the page to upload it.
- **Public share links** — one click to publish a page (and its subpages) read-only.
- **Markdown in and out** — import a `.md` file, export any page back to Markdown.
- **File storage in R2** — uploads up to 25 MB, never stored in the database.
- **MCP server** — connect AI assistants (Claude Desktop, Cursor, Zed) to your workspace.
- **Three languages** — English, Spanish and Portuguese, switchable at runtime from the
  sidebar, the login screen or **Workspace Settings**.

## Screenshots

![Page editor with cover, columns, to-dos and a table](docs/screenshots/en/editor.png)

| Dark mode | `/` command menu |
|---|---|
| ![Editor in dark mode](docs/screenshots/en/dark.png) | ![Command menu open in the editor](docs/screenshots/en/slash-menu.png) |
| **Code and math** | **Public share link** |
| ![Code block and math formula](docs/screenshots/en/code-math.png) | ![Read-only public view of a page](docs/screenshots/en/share.png) |

<details>
<summary>Login screen</summary>

![Login screen](docs/screenshots/en/login.png)

</details>

## Contents

| # | Section | What it covers |
|---|---------|----------------|
| 1 | [Stack](#stack) | What it's built with |
| 2 | [The three Cloudflare pieces](#the-three-cloudflare-pieces) | What you're actually creating |
| 3 | [Deploy](#deploy) | Three methods — pick one |
| 4 | [Run locally](#run-locally) | Develop on your machine |
| 5 | [File storage (R2)](#file-storage-r2) | Why uploads aren't in the database |
| 6 | [Database schema](#database-schema) | Every table and migration |
| 7 | [API](#api) | All HTTP routes |
| 8 | [Configuration](#configuration) | Environment variables |
| 9 | [Model Context Protocol](#model-context-protocol-mcp) | AI assistant integration |
| 10 | [Notes](#notes) | Design decisions worth knowing |

---

## Stack

| Layer | Production | Local dev |
|---|---|---|
| **Frontend** | React 18 + Vite 6 + TypeScript | same |
| **Backend** | Cloudflare Workers (Hono) | Express 5 |
| **Database** | Cloudflare D1 | `better-sqlite3` (SQLite file) |
| **File storage** | Cloudflare R2 | `uploads/` on disk |
| **AI / MCP** | Official Model Context Protocol server (`@modelcontextprotocol/sdk`) | same |

The local server is a functional replica: same routes, same request and response shapes,
so the frontend can't tell the difference.

---

## The three Cloudflare pieces

If this is your first time deploying to Cloudflare, this section is the one that matters.
You create three things, and they each have a job:

| What | Cloudflare service | Job in plain language | Created in |
|---|---|---|---|
| The website | **Workers** | Serves the app and runs the API. It's the "web host". | [step 1.4](#14-create-the-tables-and-deploy) |
| Your notes | **D1** | A SQLite database. Holds pages, blocks, and share links. | [step 1.2](#12-create-the-database-and-the-bucket) |
| Your images | **R2** | Object storage, like a private folder of files. | [step 1.2](#12-create-the-database-and-the-bucket) |

Two of them are "bindings": you create them separately, and
[`wrangler.workers.toml`](wrangler.workers.toml) tells the Worker "this variable is that
database". The names are fixed and the code expects them:

| Binding variable | Points to | If it's missing |
|---|---|---|
| `DB` | your D1 database | nothing loads |
| `BUCKET` | your R2 bucket | uploads return `503` |

---

## Deploy

| | **1. Terminal** ⭐ | **2. Git** | **3. Local** |
|---|---|---|---|
| **Who it's for** | most people | redeploying on every push | people developing the app |
| **Who builds the app** | you | Cloudflare | you |
| **Schema applied by** | `pnpm run db:migrate:prod` | the same, from your terminal | `pnpm run db:migrate:all` |
| **Redeploys** | `pnpm run deploy` | push to Git | — |

**Jump to:** [1. Terminal](#1-terminal-recommended) · [2. Git](#2-deploy-on-every-push-git) ·
[3. Local](#3-local-only-no-deploy) ·
[Moving from Cloudflare Pages](#moving-from-cloudflare-pages)

---

### 1. Terminal (recommended)

> **Prerequisites:** a Cloudflare account, and `node` + `pnpm` on your machine.

#### 1.1. Get the code

```bash
git clone https://github.com/<your-user>/markflare.git
cd markflare
pnpm install
pnpm exec wrangler login      # opens the browser to authorize your account
```

#### 1.2. Create the database and the bucket

Markflare needs two storage pieces before it can run. Create both now — neither one
existed until a few minutes ago, and both have to exist before the app works.

**The database (D1) — this is where your notes live.**

Your pages, blocks, share links and upload metadata. This is a SQLite database, which is
why a D1 row tops out at 2 MB — relevant in a moment.

**Workers & Pages → D1 SQL databases → Create database**

- Name: `markflare-db`

**The file bucket (R2) — this is where your images and attachments live.**

This one is not optional and not a detail. A D1 row can't hold more than 2 MB, and storing
bytes as base64 inflates them by a further ~33%, so keeping uploads in the database caps
you at a ~1.5 MB image. Putting them in R2 is what lifts that ceiling to **25 MB**, and it
keeps the database for text, which is what a database is good at.

**R2 → Overview → Create bucket**

- Bucket name: `markflare-files`

R2 will ask you to add a card on the free plan the first time — the free tier gives you
10 GB of storage, 1M writes and 10M reads a month, with no charge for bandwidth, which is
far more than a personal workspace uses.

> **Leave the bucket private.** Don't turn on the public `r2.dev` domain. Files are served
> through the app, and a public bucket would expose them directly, bypassing it.
>
> The name doesn't actually matter, as long as `wrangler.workers.toml` has the same one.
> `markflare-files` is just the default so these steps are copy-pasteable.

More on why this is split across two services, and what to do if you're upgrading from a
version that kept uploads in the database, in [File storage (R2)](#file-storage-r2).

#### 1.3. Point the app at your database

Open `markflare-db` in the dashboard and copy its **Database ID** (a UUID). Paste it in
[`wrangler.workers.toml`](wrangler.workers.toml):

```toml
[[d1_databases]]
binding = "DB"
database_name = "markflare-db"
database_id = "PASTE-YOUR-D1-DATABASE-ID"   # ← here
```

If you named the bucket differently, change `bucket_name` too. The ID is not a secret: it is
useless without access to your Cloudflare account.

> **Don't delete the `database_id` line.** Without it, Wrangler may create a new, empty
> database instead of using yours.

#### 1.4. Create the tables and deploy

```bash
pnpm run db:migrate:prod      # creates the tables in D1
pnpm run deploy               # builds and publishes the Worker
```

#### 1.5. Set the secrets

Login won't work until the Worker has these three values:

| Secret | Value |
|---|---|
| `AUTH_USERNAME` | the username you'll log in with |
| `AUTH_PASSWORD` | its password — use a strong one |
| `AUTH_SECRET` | a long random string; rotating it invalidates every session |

Generate `AUTH_SECRET` with `openssl rand -hex 32`. Each command asks for the value:

```bash
pnpm exec wrangler secret put AUTH_USERNAME -c wrangler.workers.toml
pnpm exec wrangler secret put AUTH_PASSWORD -c wrangler.workers.toml
pnpm exec wrangler secret put AUTH_SECRET -c wrangler.workers.toml
```

You can also add them in the dashboard, under the Worker's **Settings → Variables and
secrets**, with the **Secret** type.

#### 1.6. Done

Your site is live at `https://markflare.<your-subdomain>.workers.dev`. Sign in with the
username and password you just set.

**Custom domain (optional):** in the Worker, **Settings → Domains & Routes → Add**.

---

### 2. Deploy on every push (Git)

Do steps 1.1 to 1.5 once, commit `wrangler.workers.toml` with your database ID to your own
repository, and connect it to the Worker in **Settings → Builds**:

- **Build command**: `pnpm run build`
- **Deploy command**: `npx wrangler deploy -c wrangler.workers.toml`
- **Builds for non-production branches**: off

The default deploy command doesn't work here, because the configuration file has its own name.
Migrations are not applied on push: run `pnpm run db:migrate:prod` before pushing a version
that adds one.

---

### 3. Local only (no deploy)

Use this to work on Markflare without putting anything on the internet. There is no Cloudflare
project, no D1, and no R2 — the local server uses a SQLite file and a folder on disk.

```bash
git clone https://github.com/<your-user>/markflare.git
cd markflare
pnpm install
cp .env.example .dev.vars      # set AUTH_USERNAME, AUTH_PASSWORD, AUTH_SECRET
pnpm run db:migrate:all        # creates data/markflare.db with the schema
pnpm run dev                   # Express on :3000 + Vite on :5173
```

Open <http://localhost:5173> and sign in with the credentials in `.dev.vars`.

More detail, including the hot-reload caveat, in [Run locally](#run-locally).

---

### Moving from Cloudflare Pages

Earlier versions ran on Pages. That still works, but Cloudflare now puts its new features in
Workers. Your notes and files don't move: the Worker uses the same D1 database and R2 bucket.

1. Update the Pages site to this version first, so its database has every table.
2. Put the ID of your **existing** database in `wrangler.workers.toml`
   ([step 1.3](#13-point-the-app-at-your-database)), and your bucket's name if it isn't
   `markflare-files`.
3. Run `pnpm run deploy`. Skip `pnpm run db:migrate:prod` if you created the tables by hand:
   it would try to run `0006` again and fail.
4. Set the three secrets ([step 1.5](#15-set-the-secrets)). Use the same `AUTH_SECRET` to keep
   your API/MCP tokens valid.
5. Open the `workers.dev` address, sign in, and check your pages and images. Both sites share
   the data, so an edit or a delete in one shows up in the other.
6. If you use a custom domain, remove it from the Pages project and add it to the Worker.
   Without one the address changes: share links already sent and `MARKFLARE_URL` in your MCP
   client need the new one.
7. When everything works, disconnect Git from the Pages project or delete the project. Don't
   delete the D1 database or the R2 bucket.

To keep deploying to Pages meanwhile, push to the connected repo as before, or run
`pnpm run deploy:pages`. The Pages entry is `functions/api/[[route]].ts`; both platforms run
the same API, `worker/api.ts`.

---

## Run locally

The local stack mirrors production closely enough that you rarely need Cloudflare to work
on Markflare.

| Piece | Production | Local |
|---|---|---|
| Database | D1 | SQLite at `data/markflare.db` |
| Uploads | R2 bucket | `uploads/` on disk |
| API | Worker | Express on `:3000` |

```bash
pnpm run dev          # both servers, with hot reload
pnpm run dev:server   # API only
pnpm run dev:web      # frontend only
```

| Script | What it does |
|---|---|
| `pnpm run dev` | Express + Vite together |
| `pnpm run build` | type-check and build to `dist/` |
| `pnpm run db:migrate:all` | apply migrations to the local SQLite file |
| `pnpm run db:migrate:prod` | apply migrations to the remote D1 |
| `pnpm run preview` | run the built app in the Workers runtime, with a local D1 and R2 |
| `pnpm run deploy` | build and publish the Worker |
| `pnpm run mcp` | start the MCP server |
| `pnpm run test:mcp` | run the MCP test suite |

> **Upgrading from an older checkout?** Migration files are edited in place and tracked by
> name in `_migrations_applied`, so a database that was already migrated will **not** pick
> up schema changes. Delete `data/` and re-run `pnpm run db:migrate:all` to rebuild it.

---

## File storage (R2)

> Creating the bucket and binding it are covered in
> [step 1.2](#12-create-the-database-and-the-bucket). This section is the reasoning behind
> that split, and what to do if you're coming from an older version.

Images and attachments never go into the database. In production they land in an R2 bucket;
in local dev they land in `uploads/`. The `files` table keeps metadata only, plus a `storage`
column recording which backend owns the bytes. Uploads are capped at **25 MB**.

**Why not just use the database?** A D1 row tops out at 2 MB, and base64 inflates bytes by
a further ~33%, so the ceiling would be roughly a 1.5 MB image — and every note would
compete with those bytes for the same 500 MB on the free plan. Splitting them keeps D1 for
text, which is what it's good at, and lets the file bucket scale on its own.

**What it costs.** The free tier gives 10 GB-month of storage, 1M writes and 10M reads per
month, and bandwidth is never charged. Past that it's $0.015/GB-month, so a personal
workspace doesn't realistically leave $0.

**One rule worth knowing:** the bucket must stay private, and uploads go through
`/api/files/:id`. That route is intentionally unauthenticated so images inside public share
pages can load, which means the R2 bucket is the only thing standing between your uploads
and the open internet. Don't turn on `r2.dev`.

### Already deployed with an older version?

The old schema stored the file bytes in a `data TEXT` column, base64-encoded. Migration
files are edited in place, so the new shape only lands on a **fresh** database. If you
already have one, run this once in the D1 Console:

```sql
DROP TABLE IF EXISTS files;

CREATE TABLE files (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size INTEGER NOT NULL DEFAULT 0,
  storage TEXT NOT NULL DEFAULT 'r2',
  page_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_files_page ON files(page_id);
```

Images already embedded in your pages will 404 afterwards — their bytes went out with the
old table. Re-upload them.

---

## Database schema

All migrations live in `migrations/NNNN_*.sql`, run in filename order, each wrapped in a
transaction. They are idempotent, so re-running is safe.

| File | Adds |
|---|---|
| `0001_initial.sql` | `pages`, `blocks` (with `parent_id` + `collapsed`), indexes |
| `0002_files.sql` | `files` — metadata only; the bytes live in R2 |
| `0003_workspace.sql` | `workspace` singleton (sidebar name + icon) |
| `0004_shares.sql` | `page_shares` — public share tokens with a `revoked` tombstone |
| `0005_api_tokens.sql` | `api_tokens` — tokens for the MCP server and CLI integrations |
| `0006_page_features.sql` | `pages.deleted_at` (Trash), `is_favorite`, `full_width`, `is_project`, `cover` + index |
| `0007_block_props.sql` | `blocks.props` — JSON bag for per-block settings (image width / alignment / caption) |
| `0008_token_previews.sql` | Nothing new: cuts the API tokens already stored in full down to their preview |

> **`0006` is required before deploying this version.** The API now filters on
> `pages.deleted_at`, so against a D1 that has not applied it every page request fails with
> "no such column". Run `pnpm run db:migrate:prod` first. The file is plain `ALTER TABLE`
> statements (SQLite cannot make those idempotent), so if you apply migrations by hand in the
> dashboard, run it exactly once. The local server self-heals a half-applied dev database
> (`healSchema()` in `server/db.ts`), so `pnpm run dev` needs no extra step.
>
> The same goes for `0007`: block create/update queries now read and write `blocks.props`,
> so run `pnpm run db:migrate:prod` before deploying.

To apply them to a remote D1 from a terminal:

```bash
pnpm run db:migrate:prod     # wrangler d1 migrations apply DB --remote
```

To apply them by hand in the dashboard, open `markflare-db` → **Console** and run each file of
[`migrations/`](migrations) once, in order.

> **D1 caveat** — SQLite has no `ADD COLUMN IF NOT EXISTS`, and D1 has no `DROP COLUMN`.
> Any future migration that changes a table's shape has to use the rebuild pattern: create
> `_<table>_new` with the new shape, `INSERT INTO _<table>_new SELECT ... FROM <table>`,
> `DROP TABLE <table>`, then `ALTER TABLE _<table>_new RENAME TO <table>` — the whole script
> in one transaction.

---

## API

Everything is mounted under `/api`. 🔒 routes need a bearer token from
`POST /api/auth/login`, stored in `localStorage` and sent as `Authorization: Bearer …`.

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/login` | — | Get a 24h bearer token |
| GET | `/api/pages` | 🔒 | List all pages |
| POST | `/api/pages` | 🔒 | Create a page |
| POST | `/api/pages/import` | 🔒 | Create a page from markdown |
| GET | `/api/pages/:id` | 🔒 | Page + ordered blocks (404 if trashed, unless `?include_trashed=1`) |
| GET | `/api/pages/:id/export` | 🔒 | Export page as markdown |
| PUT | `/api/pages/:id` | 🔒 | Update page (`title`, `icon`, `parent_id`, `position`, `is_favorite`, `full_width`, `is_project`, `cover`) |
| GET | `/api/pages/trash` | 🔒 | Trashed pages whose parent is not trashed (also purges items older than 30 days) |
| DELETE | `/api/pages/trash` | 🔒 | Empty the trash (permanent) |
| DELETE | `/api/pages/:id` | 🔒 | Move page and descendants to Trash (soft delete) |
| DELETE | `/api/pages/:id/permanent` | 🔒 | Cascade delete page, descendants, blocks and their files |
| POST | `/api/pages/:id/restore` | 🔒 | Restore from Trash (to the root if its parent is still trashed) |
| POST | `/api/pages/:id/duplicate` | 🔒 | Copy a page and its blocks next to the original |
| GET | `/api/pages/:id/cascade-count` | 🔒 | How many pages/blocks a delete would remove |
| POST | `/api/pages/:id/blocks` | 🔒 | Create a block |
| PUT | `/api/blocks/:id` | 🔒 | Update a block (reparenting is cycle-safe) |
| DELETE | `/api/blocks/:id` | 🔒 | Delete a block, and its upload if nothing else references it |
| PUT | `/api/blocks/reorder` | 🔒 | Batch reorder blocks |
| POST | `/api/files/upload` | 🔒 | Upload a file (≤ 25 MB, multipart) |
| GET | `/api/files/:id` | — | Stream a file — public so share pages can render images |
| GET | `/api/workspace` | 🔒 | Get sidebar name + icon |
| PUT | `/api/workspace` | 🔒 | Update workspace |
| POST | `/api/pages/:id/share` | 🔒 | Activate a public share |
| GET | `/api/pages/:id/share` | 🔒 | Get the active share |
| DELETE | `/api/pages/:id/share` | 🔒 | Revoke a share |
| GET | `/api/share/:token` | — | Public tree for a share |
| GET | `/api/share/:token/page/:pageId` | — | Public page inside a share |
| GET | `/api/auth/tokens` | 🔒 | List your API/MCP tokens |
| POST | `/api/auth/token` | 🔒 | Create an API/MCP token |
| DELETE | `/api/auth/tokens/:id` | 🔒 | Revoke a token |
| GET | `/api/search` | 🔒 | Search pages and blocks |

`GET /api/files/:id` is unauthenticated on purpose: a shared page is viewable by anyone
with the link, and its embedded images have to load the same way. The R2 bucket stays
private — the Worker is what serves the bytes.

---

## Configuration

A template lives at `.env.example`. Copy it to `.dev.vars` and fill in real values;
`.dev.vars` is gitignored.

```bash
cp .env.example .dev.vars
```

| Variable | Required | Description |
|---|---|---|
| `AUTH_USERNAME` | yes | The single allowed username |
| `AUTH_PASSWORD` | yes | The single allowed password — use a strong one |
| `AUTH_SECRET` | yes | Long random string for signing bearer tokens. Generate with `openssl rand -hex 32`. Rotating it **invalidates every token issued so far**, which is what you want if one ever leaks. |
| `markflare_DB_PATH` | no | Override the local SQLite path (default `./data/markflare.db`) |
| `MARKFLARE_HOST` | no | Address the local server listens on (default `127.0.0.1`, this machine only) |

**Local** — read from `.dev.vars` by both `wrangler dev` and the local Express server.

**Production** — set the same three `AUTH_*` values as **Secret**-type values in the
Cloudflare dashboard, under **Settings → Variables and secrets**.

---

## Model Context Protocol (MCP)

Markflare ships an MCP server, so AI assistants can read and write your workspace.
Requires the `api_tokens` table ([`0005_api_tokens.sql`](migrations/0005_api_tokens.sql)).

Generate a token from **Account & Settings → API / MCP Token** in the app, then:

```bash
pnpm run mcp        # start the MCP server on stdio
pnpm run test:mcp   # run the end-to-end test suite
```

It can import Markdown content and `.md` files into pages, list your pages and inspect the
hierarchy, and search pages and blocks.

Client configuration for Claude Desktop, Cursor and Zed is in
[`mcp/README.md`](mcp/README.md).

---

## Notes

- **Auth** — single user. 24h HMAC-SHA256 bearer tokens, constant-time comparisons, login
  rate-limited to 5 attempts per minute per IP.
- **CORS** — same-origin only; the frontend and `/api` share a host.
- **Foreign keys** — D1 enforces them by default; the local server turns them on with
  `PRAGMA foreign_keys = ON`.
- **API tokens** — the full token is shown once, when it is created; the database keeps only
  a preview. An API token can't create, list or revoke tokens.
- **Security headers** — `public/_headers` sets a Content-Security-Policy and the usual
  hardening headers for the app. A new embed provider needs its origin in `frame-src` there.
- **Public shares** — 128-bit tokens, regenerated on every re-activation. Visitor requests
  are scoped to the share's descendant tree, so a share can't be walked upwards.
- **Deleting pages** — cascading a page also removes its blocks, the files they referenced,
  and the R2 objects. An upload is only removed once no block points at it any more, so
  duplicated images don't break when you delete one copy.

---

## Tech choices

- **pnpm** — the package manager throughout (lockfile is `pnpm-lock.yaml`), for strict
  dependency resolution with no phantom deps, a content-addressable store that saves disk
  across projects, and faster installs. `pnpm.onlyBuiltDependencies` in `package.json`
  whitelists the few packages that need build scripts (`better-sqlite3`, `esbuild`,
  `sharp`, `workerd`). `package.json` declares
  `"packageManager": "pnpm@10.11.1"`, so Cloudflare's builds use pnpm too. Every command in this README is `pnpm …` — never `npm …`.
- **`wrangler.workers.toml`, not `wrangler.toml`** — a Pages project connected to the repo would
  read `wrangler.toml` and stop letting you manage its bindings from the dashboard.

---

## License

MIT.

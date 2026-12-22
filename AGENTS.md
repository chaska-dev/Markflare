# Markflare: guide for AI agents

Markflare is a self-hosted, single-user notes app. It runs on Cloudflare (Workers + D1 + R2) or
entirely on the user's machine (Express + SQLite). This file tells you how to install it for
someone, step by step. For background, read [`README.md`](README.md).

If the user asked you to change the code, skip to [Working on the code](#working-on-the-code).

## Before you start

Ask the user which one they want, unless they already said it:

- **Local**: runs on their computer only. No account needed. Follow [Install locally](#install-locally).
- **Cloudflare**: a private site on the internet. Needs a Cloudflare account. Follow
  [Deploy to Cloudflare](#deploy-to-cloudflare).
- **Already on Cloudflare Pages**: follow
  [Moving from Cloudflare Pages](README.md#moving-from-cloudflare-pages). Never create a new
  database in that case: their notes are in the existing one.

Rules for the whole process:

1. **Keep secrets out of the chat.** Don't ask for the password in a message, and don't print
   `.dev.vars`, `.env.workers` or any token. Let the user type the values in the file.
2. **Never commit** `.dev.vars` or `.env.*` files. They are in `.gitignore`.
3. **Ask before** creating anything in the user's Cloudflare account, deploying, or connecting a
   domain. Signing in, adding a card and accepting terms are for the user to do.
4. **Never delete** a D1 database, an R2 bucket, `data/` or `uploads/`. They hold the user's notes
   and files.
5. Run each check before going on. If one fails, look at [Troubleshooting](#troubleshooting) and
   don't skip the step.

The commands work in Bash and PowerShell. Run them one at a time, from the root of the repository.

## Requirements

```bash
node -v      # 22.19 or later
pnpm -v      # 10 or later
git --version
```

If `pnpm` is missing: `npm install -g pnpm@10.11.1`. Use `pnpm` for everything else, never
`npm install`.

## Get the code

Skip this if you are already inside the repository.

```bash
git clone https://github.com/chaska-dev/Markflare.git markflare
cd markflare
```

Then install the dependencies:

```bash
pnpm install
```

## Install locally

### 1. Create the credentials file

If `.dev.vars` already exists, keep it and go to step 2. Otherwise this creates it with a random
`AUTH_SECRET`, without printing it:

```bash
node -e "const fs=require('fs'),c=require('crypto');fs.writeFileSync('.dev.vars','AUTH_USERNAME=admin\nAUTH_PASSWORD=\nAUTH_SECRET='+c.randomBytes(32).toString('hex')+'\n',{flag:'wx'})"
```

Ask the user to open `.dev.vars`, write a password after `AUTH_PASSWORD=`, change the username if
they want, and save. Wait for them to confirm.

### 2. Create the database

```bash
pnpm run db:migrate:all
```

It creates `data/markflare.db`. Running it again is safe.

### 3. Start the app

```bash
pnpm run dev
```

This command keeps running, so start it in the background. It starts the API on port 3000 and the
site on port 5173.

### 4. Check it

```bash
node -e "fetch('http://localhost:5173/api/workspace').then(r=>console.log(r.status))"
```

`401` is the right answer: the site reaches the API, and the API asks for a login. Then tell the
user to open <http://localhost:5173> and sign in with the values in `.dev.vars`.

Tell them too that the app works while that command is running, and that `pnpm run dev` starts it
again. Their notes are in `data/` and their files in `uploads/`: those two folders are the backup.

## Deploy to Cloudflare

### 1. Sign in

```bash
pnpm exec wrangler login
```

A browser window opens, and the user approves the access. Check it with
`pnpm exec wrangler whoami`. If it lists several accounts, ask which one to use and set its ID in
the `CLOUDFLARE_ACCOUNT_ID` environment variable for the next commands.

### 2. Look for existing resources

```bash
pnpm exec wrangler d1 list
pnpm exec wrangler r2 bucket list
```

If `markflare-db` or `markflare-files` is already there, stop and ask the user: it probably holds
their notes. To keep using it, take its ID from the list and skip its command in step 3.

If the R2 command fails because R2 is not enabled, the user has to turn it on in the dashboard
(**R2 → Overview**). Cloudflare asks for a card, even on the free plan.

### 3. Create the database and the bucket

```bash
pnpm exec wrangler d1 create markflare-db
pnpm exec wrangler r2 bucket create markflare-files
```

If Wrangler offers to add them to a configuration file, answer no. Leave the bucket private: don't
turn on `r2.dev`.

### 4. Set the database ID

In `wrangler.workers.toml`, replace `PASTE-YOUR-D1-DATABASE-ID` with the `database_id` that step 3
printed. Don't change anything else, and never delete that line: without it, Wrangler may create a
new, empty database.

Always pass `-c wrangler.workers.toml` to `wrangler`. Don't rename the file to `wrangler.toml`.

### 5. Create the tables

```bash
pnpm run db:migrate:prod
```

If this fails with `duplicate column name`, the tables were created by hand before. Don't drop
anything: see [Troubleshooting](#troubleshooting).

### 6. Deploy

```bash
pnpm run deploy
```

It prints the address of the site, like `https://markflare.<subdomain>.workers.dev`. On a new
account, Wrangler asks the user to choose the subdomain first.

### 7. Set the secrets

Login fails until the Worker has its three secrets. This creates a file for them, which Git
ignores:

```bash
node -e "const fs=require('fs'),c=require('crypto');fs.writeFileSync('.env.workers','AUTH_USERNAME=admin\nAUTH_PASSWORD=\nAUTH_SECRET='+c.randomBytes(32).toString('hex')+'\n',{flag:'wx'})"
```

Ask the user to write a strong password after `AUTH_PASSWORD=` (this site is on the internet),
change the username if they want, and confirm. Then upload them:

```bash
pnpm exec wrangler secret bulk .env.workers -c wrangler.workers.toml
```

When it succeeds, ask the user to store the password in their password manager, and delete
`.env.workers`.

### 8. Check it

Replace the address with the one from step 6:

```bash
node -e "fetch(process.argv[1]+'/api/workspace').then(r=>console.log(r.status))" https://markflare.<subdomain>.workers.dev
```

`401` is right. `503` means that a secret is missing. Then ask the user to open the site, sign in,
create a page and upload an image. That confirms D1 and R2.

To update later: `git pull`, `pnpm install`, `pnpm run db:migrate:prod` and `pnpm run deploy`, in
that order. Keep the user's `database_id` if Git reports a conflict in `wrangler.workers.toml`.

## Connect an AI assistant (optional)

Markflare includes an MCP server that runs on the user's computer and talks to a local or a
deployed Markflare.

1. Ask the user to create a token in the app: user menu → **API / MCP Token**. It is shown once.
2. Add the server to their client, with the examples in [`mcp/README.md`](mcp/README.md). Set
   `MARKFLARE_URL` to `http://localhost:3000` or to the deployed address.
3. Let the user paste the token in `MARKFLARE_API_TOKEN` themselves, and restart the client.

## Troubleshooting

| Problem | What to do |
|---|---|
| `Missing AUTH_USERNAME / AUTH_PASSWORD / AUTH_SECRET` | A value in `.dev.vars` is empty or the file is missing. |
| Port 3000 or 5173 in use | Find out what uses it and ask before stopping it. To use others, set `PORT` and `API_PORT` to the same number, and `VITE_PORT` for the site. |
| `better-sqlite3` can't load its bindings | The Node version changed or the build was blocked. Run `pnpm rebuild better-sqlite3`. |
| Login answers `429` | Five attempts per minute. Wait a minute. |
| Login answers `503` on Cloudflare | A secret is missing. List the names with `pnpm exec wrangler secret list -c wrangler.workers.toml`. |
| Uploads answer `503` | The `BUCKET` binding is missing in `wrangler.workers.toml`. |
| `no such table` or `no such column` | Migrations are pending. Run `db:migrate:all` (local) or `db:migrate:prod` (Cloudflare). |
| `duplicate column name` in `db:migrate:prod` | The database was set up by hand, so Wrangler repeats migrations it doesn't know about. If the app already works, skip the step. Otherwise show the user the error and compare the tables with `migrations/`. |
| The deployed site has no notes | Check `database_id` before anything else: it may point to another database. |

## Working on the code

| Path | What it is |
|---|---|
| `src/` | React + Vite frontend |
| `worker/api.ts` | The API on Cloudflare (Hono) |
| `worker/index.ts`, `functions/api/[[route]].ts` | Entries for Workers and for Pages. Both use `worker/api.ts` |
| `server/` | The same API for local use (Express + SQLite) |
| `server/shared/` | Code that both APIs use |
| `migrations/` | Database schema, in order |
| `mcp/` | MCP server |

- **Two APIs, one behaviour.** A change to a route in `worker/api.ts` goes in `server/index.ts`
  too, and the other way round.
- **Block edits** in the editor are saved through `src/utils/blockSaves.ts`, not with
  `api.blocks.*` directly, so that a failed save is retried.
- **Interface text** goes in `src/i18n/en.ts`, `es.ts` and `pt.ts`, always in the three.
- **Schema changes** need a new file in `migrations/`. Don't edit one that was already released.
- **A new embed provider** needs its origin in `frame-src`, in `public/_headers`.
- **Documentation** has three versions: `README.md`, `README.es.md` and `README.pt-BR.md`.

Before you finish, run:

```bash
pnpm run typecheck
pnpm run build
```

To try the build in the Workers runtime, with a local D1 and R2:

```bash
pnpm run db:migrate:local
pnpm run preview
```

`pnpm run test:mcp` tests the MCP tools against the running app. It creates pages in it, so don't
run it against a workspace with real notes.

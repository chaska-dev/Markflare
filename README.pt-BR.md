<div align="center">
  <img src="public/logo.svg" alt="Logo do Markflare" width="220" />
  <h1>Markflare</h1>

  <a href="README.md"><img src="https://img.shields.io/badge/English-404040?style=for-the-badge" alt="English" /></a>
  <a href="README.es.md"><img src="https://img.shields.io/badge/Espa%C3%B1ol-404040?style=for-the-badge" alt="Español" /></a>
  <a href="README.pt-BR.md"><img src="https://img.shields.io/badge/Portugu%C3%AAs-F38020?style=for-the-badge" alt="Português" /></a>
</div>

<div align="center">

Um espaço de notas em blocos, auto-hospedado, que roda inteiramente na **Cloudflare**.

</div>

Páginas com subpáginas aninhadas, listas de tarefas, blocos de código, tabelas, links públicos
de compartilhamento, upload de imagens e arquivos, e uma interface em inglês, espanhol
e português.

---

## O que está incluído

- **Editor de blocos** — digite `/` para abrir o menu de comandos: títulos, listas, tarefas,
  código, fórmulas, tabelas, citações, destaques, imagens, arquivos, subpáginas, favoritos da
  web e conteúdo incorporado (YouTube, Vimeo, Loom, Figma, Google Maps, CodePen, Spotify).
- **Páginas aninhadas** — uma página pode conter subpáginas, e ao excluí-la as subpáginas também
  são excluídas.
- **Arrastar e soltar** — mova blocos, aninhe-os soltando no meio de outro, ou solte uma imagem ou
  um documento direto na página para fazer o upload.
- **Links públicos** — publique uma página (e suas subpáginas) em modo somente leitura com um
  clique.
- **Markdown na entrada e na saída** — importe um arquivo `.md` ou exporte qualquer página para
  Markdown.
- **Arquivos no R2** — uploads de até 25 MB, nunca armazenados no banco de dados.
- **Servidor MCP** — conecte assistentes de IA (Claude Desktop, Cursor, Zed) ao seu espaço.
- **Três idiomas** — inglês, espanhol e português, com troca na hora pela barra lateral, pela tela
  de login ou pelas **Configurações do Workspace**.

## Capturas de tela

> A interface do app está disponível em inglês e espanhol; as capturas abaixo estão em inglês.

![Editor com capa, colunas, tarefas e uma tabela](docs/screenshots/en/editor.png)

| Modo escuro | Menu de comandos `/` |
|---|---|
| ![Editor no modo escuro](docs/screenshots/en/dark.png) | ![Menu de comandos aberto no editor](docs/screenshots/en/slash-menu.png) |
| **Código e fórmulas** | **Link público** |
| ![Bloco de código e fórmula matemática](docs/screenshots/en/code-math.png) | ![Visualização pública somente leitura de uma página](docs/screenshots/en/share.png) |

<details>
<summary>Tela de login</summary>

![Tela de login](docs/screenshots/en/login.png)

</details>

## Conteúdo

| # | Seção | O que explica |
|---|-------|---------------|
| 1 | [Tecnologias](#tecnologias) | Com o que foi feito |
| 2 | [As três peças da Cloudflare](#as-três-peças-da-cloudflare) | O que você vai criar de fato |
| 3 | [Deploy](#deploy) | Três métodos: escolha um |
| 4 | [Rodar localmente](#rodar-localmente) | Desenvolver na sua máquina |
| 5 | [Armazenamento de arquivos (R2)](#armazenamento-de-arquivos-r2) | Por que os uploads não ficam no banco de dados |
| 6 | [Esquema do banco de dados](#esquema-do-banco-de-dados) | Todas as tabelas, em SQL para copiar e colar |
| 7 | [API](#api) | Todas as rotas HTTP |
| 8 | [Configuração](#configuração) | Variáveis de ambiente |
| 9 | [Model Context Protocol](#model-context-protocol-mcp) | Integração com assistentes de IA |
| 10 | [Notas](#notas) | Decisões de design que vale a pena conhecer |

---

## Tecnologias

| Camada | Produção | Desenvolvimento local |
|---|---|---|
| **Frontend** | React 18 + Vite 5 + TypeScript | igual |
| **Backend** | Cloudflare Pages Functions (Hono) | Express 5 |
| **Banco de dados** | Cloudflare D1 | `better-sqlite3` (arquivo SQLite) |
| **Arquivos** | Cloudflare R2 | `uploads/` em disco |
| **IA / MCP** | Servidor oficial do Model Context Protocol (`@modelcontextprotocol/sdk`) | igual |

O servidor local é uma réplica funcional: mesmas rotas e mesmos formatos de requisição e resposta,
então o frontend não percebe a diferença.

---

## As três peças da Cloudflare

Se é a primeira vez que você faz deploy na Cloudflare, esta é a seção que importa. Você vai criar
três coisas, e cada uma tem sua função:

| O quê | Serviço da Cloudflare | Função em palavras simples | Criado em |
|---|---|---|---|
| O site | **Pages** | Serve o app e executa a API. É a "hospedagem". | [passo 1.4](#14-criar-o-projeto-do-pages) |
| Suas notas | **D1** | Um banco de dados SQLite. Guarda páginas, blocos e links de compartilhamento. | [passo 1.2](#12-criar-o-banco-de-dados-e-o-bucket) |
| Suas imagens | **R2** | Armazenamento de objetos, como uma pasta privada de arquivos. | [passo 1.2](#12-criar-o-banco-de-dados-e-o-bucket) |

Duas delas são "bindings" (vínculos): você as cria separadamente e depois diz ao Pages "esta variável
é aquele banco de dados". Os nomes são fixos, e o código espera exatamente estes:

| Variável do binding | Aponta para | Se faltar |
|---|---|---|
| `DB` | seu banco de dados D1 | nada carrega |
| `BUCKET` | seu bucket do R2 | os uploads retornam `503` |

---

## Deploy

São três métodos. Todos terminam com a mesma coisa rodando em `https://markflare.pages.dev`.

| | **1. Painel web** ⭐ | **2. Local** | **3. Terminal** |
|---|---|---|---|
| **Para quem é** | a maioria das pessoas | quem desenvolve o app | quem automatiza tudo |
| **Precisa de terminal?** | só para `pnpm install` e o build | sim | sim |
| **Quem faz o build** | você, ou o Pages a cada push | você | você |
| **O esquema é aplicado** | colando SQL em um console web | com `pnpm run db:migrate:all` | com `pnpm run db:migrate:prod` |
| **Os bindings são definidos em** | na interface do Pages | não são necessários | um `wrangler.toml` local |
| **Para refazer o deploy** | arraste `dist/` de novo, ou faça push no Git | — | `pnpm run deploy` |

> **Por que não há um `wrangler.toml` no repositório** — é de propósito. Se esse arquivo existe, o
> Cloudflare Pages deixa de permitir que você gerencie os bindings e segredos pelo painel web, e você
> teria que manter o arquivo sincronizado. Os métodos 1 e 2 nunca precisam dele. O método 3 cria um
> localmente; veja abaixo.

**Ir para:** [1. Painel web](#1-painel-web-da-cloudflare-recomendado) ·
[2. Local](#2-somente-local-sem-deploy) · [3. Terminal](#3-terminal-cli-wrangler)

---

### 1. Painel web da Cloudflare (recomendado)

> **Tempo:** cerca de 15 minutos. **Pré-requisitos:** uma conta na Cloudflare, e `node` + `pnpm` na sua
> máquina.

#### 1.1. Obter o código e fazer o build

Escolha a variante que preferir:

**Variante A — fazer o build você mesmo e enviar a pasta**

```bash
git clone https://github.com/<your-user>/markflare.git
cd markflare
pnpm install
pnpm run build
```

Isso gera uma pasta `dist/`. Não tem `git`? Baixe o código em **Code → Download ZIP**, extraia e
execute o mesmo `pnpm install && pnpm run build`.

**Variante B — conectar ao Git e deixar o Pages fazer o build a cada push**

Envie o repositório para o GitHub e, no passo de criação do projeto, escolha **Connect to Git** em vez
de **Upload assets**. A Cloudflare refaz o build a cada push, então você não precisa mais executar
`pnpm run build` localmente.

```bash
git remote add origin https://github.com/<your-user>/markflare.git
git push -u origin main
```

#### 1.2. Criar o banco de dados e o bucket

O Markflare precisa de duas peças de armazenamento antes de rodar. Crie as duas agora: ambas precisam
existir para o app funcionar.

**O banco de dados (D1) — é aqui que ficam suas notas.**

Suas páginas, blocos, links de compartilhamento e os metadados dos uploads. É um banco de dados SQLite,
e por isso uma linha do D1 tem no máximo 2 MB, o que será relevante logo a seguir.

**Workers & Pages → D1 SQL databases → Create database**

- Nome: `markflare-db`

**O bucket de arquivos (R2) — é aqui que ficam suas imagens e anexos.**

Ele não é opcional nem um detalhe. Uma linha do D1 não comporta mais de 2 MB, e guardar bytes em base64
os aumenta em mais ~33%, então manter os uploads no banco de dados limitaria você a imagens de ~1,5 MB.
Colocá-los no R2 eleva esse teto para **25 MB** e deixa o banco de dados para o texto, que é o que ele
faz bem.

**R2 → Overview → Create bucket**

- Nome do bucket: `markflare-files`

Na primeira vez, o R2 vai pedir que você cadastre um cartão mesmo no plano gratuito. Esse plano oferece
10 GB de armazenamento, 1 milhão de escritas e 10 milhões de leituras por mês, sem cobrança de largura
de banda: muito mais do que um espaço pessoal usa.

> **Deixe o bucket privado.** Não ative o domínio público `r2.dev`. Os arquivos são servidos pelo app, e
> um bucket público os exporia diretamente, sem passar por ele.
>
> O nome em si não importa, desde que você o vincule como `BUCKET` no passo 1.5. `markflare-files` é
> apenas o padrão, para que estes passos possam ser copiados e colados.

Em [Armazenamento de arquivos (R2)](#armazenamento-de-arquivos-r2) você encontra o motivo dessa divisão
em dois serviços e o que fazer se estiver atualizando de uma versão que guardava os uploads no banco de
dados.

#### 1.3. Criar as tabelas

Abra `markflare-db` → aba **Console**. Cole cada um dos cinco blocos abaixo e clique em **Execute**, em
ordem. Depois execute uma única vez os comandos `ALTER TABLE` de
[`0006_page_features.sql`](migrations/0006_page_features.sql) (veja
[Esquema do banco de dados](#esquema-do-banco-de-dados)).

Todos os blocos usam `IF NOT EXISTS`, então é seguro executar qualquer um deles novamente. O SQL completo
também está em [`migrations/`](migrations), caso prefira aplicá-lo pelo terminal: veja
[Esquema do banco de dados](#esquema-do-banco-de-dados).

<details>
<summary><strong>Bloco 1</strong> — <code>0001_initial.sql</code>: páginas e blocos</summary>

```sql
CREATE TABLE IF NOT EXISTS pages (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL DEFAULT 'Untitled',
  icon TEXT NOT NULL DEFAULT '📄',
  parent_id TEXT,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (parent_id) REFERENCES pages(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS blocks (
  id TEXT PRIMARY KEY,
  page_id TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'paragraph',
  content TEXT NOT NULL DEFAULT '',
  checked INTEGER NOT NULL DEFAULT 0,
  language TEXT NOT NULL DEFAULT '',
  position INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  parent_id TEXT,
  collapsed INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_pages_parent ON pages(parent_id);
CREATE INDEX IF NOT EXISTS idx_blocks_page ON blocks(page_id);
CREATE INDEX IF NOT EXISTS idx_blocks_position ON blocks(page_id, position);
```

</details>

<details>
<summary><strong>Bloco 2</strong> — <code>0002_files.sql</code>: metadados dos arquivos enviados</summary>

```sql
CREATE TABLE IF NOT EXISTS files (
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

</details>

<details>
<summary><strong>Bloco 3</strong> — <code>0003_workspace.sql</code>: nome e ícone da barra lateral</summary>

```sql
CREATE TABLE IF NOT EXISTS workspace (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name TEXT NOT NULL DEFAULT 'My Workspace',
  icon TEXT NOT NULL DEFAULT '📋',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO workspace (id, name, icon) VALUES (1, 'My Workspace', '📋');
```

</details>

<details>
<summary><strong>Bloco 4</strong> — <code>0004_shares.sql</code>: tokens dos links públicos</summary>

```sql
CREATE TABLE IF NOT EXISTS page_shares (
  page_id TEXT PRIMARY KEY,
  token TEXT NOT NULL UNIQUE,
  revoked INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_page_shares_token ON page_shares(token);
```

</details>

<details>
<summary><strong>Bloco 5</strong> — <code>0005_api_tokens.sql</code>: tokens para o servidor MCP</summary>

```sql
CREATE TABLE IF NOT EXISTS api_tokens (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL DEFAULT 'MCP Token',
  token TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_api_tokens_id ON api_tokens(id);
```

</details>

#### 1.4. Criar o projeto do Pages

**Workers & Pages → Create application → Pages**

- **Upload assets** (variante A): nome do projeto `markflare`, branch de produção `main`, e arraste sua
  pasta `dist/` para a área de upload.
- **Connect to Git** (variante B): escolha sua conta do GitHub e o repositório `markflare`, nome do
  projeto `markflare`, branch de produção `main`.

Se você escolheu **Connect to Git**, defina o seguinte na tela de configuração do build, pois os campos
não vêm preenchidos:

- **Build command**: `pnpm run build` ← obrigatório. Se ficar em branco, o Pages pula o build por
  completo e falha, porque `functions/` precisa das dependências instaladas.
- **Build output directory**: `dist`
- **Root directory**: deixe em branco

A Cloudflare detecta `functions/api/[[route]].ts` automaticamente e o publica como sua API.

#### 1.5. Conectar os bindings e os segredos

Em **Settings → Functions**:

- **Compatibility date** → `2024-09-01`
- **D1 database bindings → Add**:
  - Variable name: `DB`
  - D1 database: `markflare-db`
- **R2 bucket bindings → Add**:
  - Variable name: `BUCKET`
  - R2 bucket: `markflare-files`

Em **Settings → Variables and secrets → Add** (use o tipo **Encrypt**, não Plaintext):

| Variável | Valor |
|---|---|
| `AUTH_USERNAME` | o usuário com que você fará login |
| `AUTH_PASSWORD` | a senha dele; use uma forte |
| `AUTH_SECRET` | uma string aleatória longa; trocá-la invalida todas as sessões |

Gere `AUTH_SECRET` com:

```bash
openssl rand -hex 32
```

> **Importante:** o Pages injeta os bindings e segredos no Worker no **próximo deploy**. Se o login falhar
> com `503` logo depois de adicioná-los, force um novo deploy: envie um commit vazio ou clique em **Retry
> deployment** no build mais recente.

#### 1.6. Pronto

Seu site está no ar em `https://markflare.pages.dev`. Faça login com o `AUTH_USERNAME` e o
`AUTH_PASSWORD` que você acabou de definir.

**Domínio próprio (opcional):** **Custom domains → Set up a custom domain** e siga as instruções. A
Cloudflare emite o certificado automaticamente.

---

### 2. Somente local (sem deploy)

Use para trabalhar no Markflare sem publicar nada na internet. Não há projeto na Cloudflare, nem D1, nem
R2: o servidor local usa um arquivo SQLite e uma pasta em disco.

```bash
git clone https://github.com/<your-user>/markflare.git
cd markflare
pnpm install
cp .env.example .dev.vars      # defina AUTH_USERNAME, AUTH_PASSWORD, AUTH_SECRET
pnpm run db:migrate:all        # cria data/markflare.db com o esquema
pnpm run dev                   # Express em :3000 + Vite em :5173
```

Abra <http://localhost:5173> e faça login com as credenciais de `.dev.vars`.

Há mais detalhes em [Rodar localmente](#rodar-localmente).

---

### 3. Terminal (CLI `wrangler`)

Este método automatiza todo o deploy. Como os bindings são gerenciados por um arquivo de configuração em
vez do painel web, ele precisa de um `wrangler.toml` local, e é por isso que o repositório não inclui um.

#### 3.1. Fazer o build

```bash
git clone https://github.com/<your-user>/markflare.git
cd markflare
pnpm install
pnpm run build
```

#### 3.2. Criar o banco de dados e o bucket do projeto

São as mesmas duas peças do [passo 1.2](#12-criar-o-banco-de-dados-e-o-bucket), e aqui também são criadas
pelo painel web.

**O banco de dados (D1)** — **Workers & Pages → D1 SQL databases → Create database**, com o nome
`markflare-db`. Abra-o e copie o **Database ID** (um UUID): você vai precisar dele no passo 3.3.

**O bucket de arquivos (R2)** — **R2 → Overview → Create bucket**, com o nome `markflare-files`. Deixe-o
privado; aqui também não há motivo para expô-lo.

#### 3.3. Criar um `wrangler.toml` local

Na raiz do projeto:

```toml
name = "markflare"
compatibility_date = "2024-09-01"
pages_build_output_dir = "dist"

[[d1_databases]]
binding = "DB"
database_name = "markflare-db"
database_id = "COLE-AQUI-SEU-UUID-DO-D1"   # ← o UUID do passo 3.2

[[r2_buckets]]
binding = "BUCKET"
bucket_name = "markflare-files"
```

**Não faça commit deste arquivo**: ele contém o UUID do D1 específico do seu projeto.

#### 3.4. Aplicar o esquema

```bash
pnpm run db:migrate:prod
```

Isso executa `wrangler d1 migrations apply markflare-db --remote`, que lê em ordem todos os arquivos de
`migrations/` e os aplica em um único lote.

#### 3.5. Fazer o deploy

```bash
pnpm run deploy
```

Equivale a `pnpm run build && wrangler pages deploy dist`. O projeto do Pages é criado no primeiro deploy
se ainda não existir.

#### 3.6. Definir os segredos

O deploy funciona, mas o login não vai funcionar até você adicionar os três valores `AUTH_*`. Também neste
método eles ficam no painel web: **Settings → Variables and secrets → Add** (tipo **Encrypt**):
`AUTH_USERNAME`, `AUTH_PASSWORD`, `AUTH_SECRET`.

**Domínio próprio (opcional):** **Custom domains → Set up a custom domain**.

---

## Rodar localmente

O ambiente local é tão parecido com o de produção que você raramente precisa da Cloudflare para trabalhar
no Markflare.

| Peça | Produção | Local |
|---|---|---|
| Banco de dados | D1 | SQLite em `data/markflare.db` |
| Uploads | bucket do R2 | `uploads/` em disco |
| API | Pages Function | Express em `:3000` |

```bash
pnpm run dev          # os dois servidores, com hot reload
pnpm run dev:server   # somente a API
pnpm run dev:web      # somente o frontend
```

| Script | O que faz |
|---|---|
| `pnpm run dev` | Express + Vite juntos |
| `pnpm run build` | verifica os tipos e gera o build em `dist/` |
| `pnpm run db:migrate:all` | aplica as migrações ao arquivo SQLite local |
| `pnpm run db:migrate:prod` | aplica as migrações ao D1 remoto |
| `pnpm run mcp` | inicia o servidor MCP |
| `pnpm run test:mcp` | executa os testes do MCP |

> **Atualizando de uma cópia antiga?** Os arquivos de migração são editados diretamente e registrados por
> nome em `_migrations_applied`, então um banco de dados já migrado **não** vai receber as mudanças de
> esquema. Exclua `data/` e execute `pnpm run db:migrate:all` de novo para reconstruí-lo. Isso apaga as
> notas locais que estiverem nele.

---

## Armazenamento de arquivos (R2)

> A criação do bucket e o vínculo estão explicados no
> [passo 1.2](#12-criar-o-banco-de-dados-e-o-bucket). Esta seção traz o motivo dessa divisão e o que fazer
> se você vem de uma versão mais antiga.

Imagens e anexos nunca vão para o banco de dados. Em produção, ficam em um bucket do R2; no
desenvolvimento local, em `uploads/`. A tabela `files` guarda apenas metadados, mais uma coluna `storage`
que registra qual backend tem os bytes. O limite de upload é de **25 MB**.

**Por que não usar o banco de dados?** Uma linha do D1 comporta no máximo 2 MB, e base64 aumenta os bytes
em mais ~33%, então o teto seria uma imagem de cerca de 1,5 MB, e todas as notas disputariam com esses
bytes os mesmos 500 MB do plano gratuito. Separar os dois deixa o D1 para o texto, que é o que ele faz bem,
e permite que o bucket cresça por conta própria.

**Quanto custa.** O plano gratuito oferece 10 GB-mês de armazenamento, 1 milhão de escritas e 10 milhões de
leituras por mês, e a largura de banda nunca é cobrada. Acima disso, custa US$ 0,015 por GB-mês, então na
prática um espaço pessoal não sai de US$ 0.

**Uma regra que vale a pena conhecer:** o bucket deve continuar privado, e os uploads passam por
`/api/files/:id`. Essa rota não exige autenticação de propósito, para que as imagens das páginas públicas
carreguem, o que significa que o bucket do R2 é a única coisa entre seus uploads e a internet aberta. Não
ative o `r2.dev`.

### Já fez deploy de uma versão antiga?

O esquema antigo guardava os bytes dos arquivos em uma coluna `data TEXT`, codificados em base64. Os
arquivos de migração são editados diretamente, então a nova estrutura só chega a um banco de dados
**novo**. Se você já tem um, execute isto uma vez no console do D1:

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

As imagens que já estavam nas suas páginas vão retornar 404 depois disso, porque os bytes foram embora com
a tabela antiga. Envie-as novamente.

---

## Esquema do banco de dados

Todas as migrações ficam em `migrations/NNNN_*.sql` e são executadas na ordem dos nomes, cada uma dentro de
uma transação. São idempotentes, exceto as que usam `ALTER TABLE` (veja a nota sobre `0006` abaixo).

| Arquivo | Adiciona |
|---|---|
| `0001_initial.sql` | `pages`, `blocks` (com `parent_id` + `collapsed`), índices |
| `0002_files.sql` | `files` — somente metadados; os bytes ficam no R2 |
| `0003_workspace.sql` | registro único `workspace` (nome e ícone da barra lateral) |
| `0004_shares.sql` | `page_shares` — tokens de links públicos com marcação `revoked` |
| `0005_api_tokens.sql` | `api_tokens` — tokens para o servidor MCP e integrações de CLI |
| `0006_page_features.sql` | `pages.deleted_at` (lixeira), `is_favorite`, `full_width`, `is_project`, `cover` + índice |
| `0007_block_props.sql` | `blocks.props` — JSON com os ajustes de cada bloco (largura / alinhamento / legenda da imagem) |
| `0008_token_previews.sql` | Nada novo: reduz à prévia os tokens de API que eram gravados por inteiro |

> **A `0006` é obrigatória antes do deploy desta versão.** A API agora filtra por `pages.deleted_at`, então,
> em um D1 que não a tenha aplicado, toda requisição de página falha com "no such column". Execute antes
> `pnpm run db:migrate:prod`. O arquivo contém comandos `ALTER TABLE` simples (o SQLite não permite torná-los
> idempotentes), então, se você aplica as migrações à mão no painel web, execute-o exatamente uma vez. O
> servidor local repara sozinho um banco de desenvolvimento aplicado pela metade (`healSchema()` em
> `server/db.ts`), portanto `pnpm run dev` não precisa de nenhum passo extra.
>
> O mesmo vale para a `0007`: as consultas que criam e atualizam blocos agora leem e gravam `blocks.props`,
> então execute `pnpm run db:migrate:prod` antes do deploy.

Para aplicá-las a um D1 remoto pelo terminal:

```bash
pnpm run db:migrate:prod     # wrangler d1 migrations apply markflare-db --remote
```

Para aplicá-las à mão no painel web, use os cinco blocos do [passo 1.3](#13-criar-as-tabelas).

> **Limitação do D1** — o SQLite não tem `ADD COLUMN IF NOT EXISTS`, e o D1 não tem `DROP COLUMN`. Qualquer
> migração futura que mude a estrutura de uma tabela precisa usar o padrão de reconstrução: criar
> `_<table>_new` com a nova estrutura, `INSERT INTO _<table>_new SELECT ... FROM <table>`,
> `DROP TABLE <table>` e depois `ALTER TABLE _<table>_new RENAME TO <table>`, com o script inteiro em uma
> única transação.

---

## API

Tudo fica sob `/api`. As rotas com 🔒 precisam de um token bearer obtido em `POST /api/auth/login`,
armazenado em `localStorage` e enviado como `Authorization: Bearer …`.

| Método | Rota | Auth | Finalidade |
|---|---|---|---|
| POST | `/api/auth/login` | — | Obter um token bearer de 24 h |
| GET | `/api/pages` | 🔒 | Listar todas as páginas |
| POST | `/api/pages` | 🔒 | Criar uma página |
| POST | `/api/pages/import` | 🔒 | Criar uma página a partir de Markdown |
| GET | `/api/pages/:id` | 🔒 | Página + blocos ordenados (404 se estiver na lixeira, exceto com `?include_trashed=1`) |
| GET | `/api/pages/:id/export` | 🔒 | Exportar a página para Markdown |
| PUT | `/api/pages/:id` | 🔒 | Atualizar a página (`title`, `icon`, `parent_id`, `position`, `is_favorite`, `full_width`, `is_project`, `cover`) |
| GET | `/api/pages/trash` | 🔒 | Páginas na lixeira cuja página superior não está nela (também remove as de mais de 30 dias) |
| DELETE | `/api/pages/trash` | 🔒 | Esvaziar a lixeira (permanente) |
| DELETE | `/api/pages/:id` | 🔒 | Mover a página e seus descendentes para a lixeira (exclusão lógica) |
| DELETE | `/api/pages/:id/permanent` | 🔒 | Excluir em cascata a página, seus descendentes, blocos e arquivos |
| POST | `/api/pages/:id/restore` | 🔒 | Restaurar da lixeira (para a raiz se a página superior ainda estiver nela) |
| POST | `/api/pages/:id/duplicate` | 🔒 | Copiar uma página e seus blocos ao lado da original |
| GET | `/api/pages/:id/cascade-count` | 🔒 | Quantas páginas e blocos uma exclusão removeria |
| POST | `/api/pages/:id/blocks` | 🔒 | Criar um bloco |
| PUT | `/api/blocks/:id` | 🔒 | Atualizar um bloco (trocar de pai não pode criar ciclos) |
| DELETE | `/api/blocks/:id` | 🔒 | Excluir um bloco, e seu arquivo se nada mais o usar |
| PUT | `/api/blocks/reorder` | 🔒 | Reordenar blocos em lote |
| POST | `/api/files/upload` | 🔒 | Enviar um arquivo (≤ 25 MB, multipart) |
| GET | `/api/files/:id` | — | Servir um arquivo; é pública para que as páginas compartilhadas exibam imagens |
| GET | `/api/workspace` | 🔒 | Obter o nome e o ícone da barra lateral |
| PUT | `/api/workspace` | 🔒 | Atualizar o espaço de trabalho |
| POST | `/api/pages/:id/share` | 🔒 | Ativar um link público |
| GET | `/api/pages/:id/share` | 🔒 | Obter o link ativo |
| DELETE | `/api/pages/:id/share` | 🔒 | Revogar um link |
| GET | `/api/share/:token` | — | Árvore pública de um link |
| GET | `/api/share/:token/page/:pageId` | — | Página pública dentro de um link |
| GET | `/api/auth/tokens` | 🔒 | Listar seus tokens de API/MCP |
| POST | `/api/auth/token` | 🔒 | Criar um token de API/MCP |
| DELETE | `/api/auth/tokens/:id` | 🔒 | Revogar um token |
| GET | `/api/search` | 🔒 | Pesquisar em páginas e blocos |

`GET /api/files/:id` não exige autenticação de propósito: qualquer pessoa com o link pode ver uma página
compartilhada, e as imagens dela precisam carregar do mesmo jeito. O bucket do R2 continua privado: é o
Worker que serve os bytes.

---

## Configuração

Há um modelo em `.env.example`. Copie-o para `.dev.vars` e preencha com os valores reais; `.dev.vars` está no
`.gitignore`.

```bash
cp .env.example .dev.vars
```

| Variável | Obrigatória | Descrição |
|---|---|---|
| `AUTH_USERNAME` | sim | O único usuário permitido |
| `AUTH_PASSWORD` | sim | A única senha permitida; use uma forte |
| `AUTH_SECRET` | sim | String aleatória longa para assinar os tokens bearer. Gere com `openssl rand -hex 32`. Trocá-la **invalida todos os tokens emitidos até então**, que é exatamente o que você quer se algum vazar. |
| `markflare_DB_PATH` | não | Altera o caminho do SQLite local (padrão `./data/markflare.db`) |
| `MARKFLARE_HOST` | não | Endereço em que o servidor local escuta (padrão `127.0.0.1`, só esta máquina) |

**Local** — tanto o `wrangler pages dev` quanto o servidor Express local leem `.dev.vars`.

**Produção** — defina os mesmos três valores `AUTH_*` como segredos do tipo **Encrypt** no painel da
Cloudflare, em **Settings → Variables and secrets**.

---

## Model Context Protocol (MCP)

O Markflare inclui um servidor MCP, para que assistentes de IA possam ler e escrever no seu espaço. Requer a
tabela `api_tokens` ([bloco 5](#13-criar-as-tabelas)).

Gere um token no app em **Account & Settings → API / MCP Token** e depois:

```bash
pnpm run mcp        # inicia o servidor MCP em stdio
pnpm run test:mcp   # executa os testes de ponta a ponta
```

Ele pode importar conteúdo Markdown e arquivos `.md` como páginas, listar suas páginas e ver a hierarquia, e
pesquisar em páginas e blocos.

A configuração de cliente para Claude Desktop, Cursor e Zed está em [`mcp/README.md`](mcp/README.md) (em
inglês).

---

## Notas

- **Autenticação** — um único usuário. Tokens bearer HMAC-SHA256 de 24 h, comparações em tempo constante e
  login limitado a 5 tentativas por minuto por IP.
- **CORS** — somente mesma origem; o frontend e `/api` compartilham o host.
- **Chaves estrangeiras** — o D1 as aplica por padrão; o servidor local as ativa com
  `PRAGMA foreign_keys = ON`.
- **Tokens de API** — o token completo aparece uma única vez, ao ser criado; o banco guarda só uma
  prévia. Um token de API não pode criar, listar nem revogar tokens.
- **Cabeçalhos de segurança** — `public/_headers` define uma Content-Security-Policy e os cabeçalhos
  usuais no Pages. Um novo provedor de conteúdo incorporado precisa da sua origem em `frame-src`.
- **Links públicos** — tokens de 128 bits, gerados de novo a cada reativação. As requisições dos visitantes
  ficam restritas à árvore de descendentes do link, então não é possível subir para páginas superiores.
- **Excluir páginas** — excluir uma página em cascata também remove seus blocos, os arquivos que eles usavam
  e os objetos do R2. Um upload só é removido quando nenhum bloco aponta mais para ele, então imagens
  duplicadas não quebram quando você exclui uma das cópias.

---

## Decisões técnicas

- **pnpm** — é o gerenciador de pacotes de todo o projeto (o lockfile é `pnpm-lock.yaml`), pela resolução
  estrita sem dependências fantasmas, pelo armazenamento endereçado por conteúdo que economiza disco entre
  projetos e pelas instalações mais rápidas. `pnpm.onlyBuiltDependencies` em `package.json` autoriza os poucos
  pacotes que precisam de scripts de build (`better-sqlite3`, `esbuild`, `sharp`, `workerd`). Como o Pages
  executa `npm install` por padrão em um projeto pnpm, o `package.json` declara
  `"packageManager": "pnpm@10.11.1"` para que o Corepack escolha o pnpm automaticamente. Todos os comandos
  deste README são `pnpm …`, nunca `npm …`.
- **Sem `wrangler.toml` no repositório** — veja [Deploy](#deploy).

---

## Licença

MIT.

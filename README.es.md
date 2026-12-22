<div align="center">
  <img src="public/logo.svg" alt="Logo de Markflare" width="220" />
  <h1>Markflare</h1>

  <a href="README.md"><img src="https://img.shields.io/badge/English-404040?style=for-the-badge" alt="English" /></a>
  <a href="README.es.md"><img src="https://img.shields.io/badge/Espa%C3%B1ol-F38020?style=for-the-badge" alt="Español" /></a>
  <a href="README.pt-BR.md"><img src="https://img.shields.io/badge/Portugu%C3%AAs-404040?style=for-the-badge" alt="Português" /></a>
</div>

<div align="center">

Un espacio de notas por bloques, autoalojado, que funciona por completo sobre **Cloudflare**.

</div>

Páginas con subpáginas anidadas, listas de tareas, bloques de código, tablas, enlaces
públicos para compartir, subida de imágenes y archivos, y una interfaz en inglés, español
y portugués.

---

## Qué incluye

- **Editor de bloques** — escribe `/` para abrir el menú de comandos: títulos, listas,
  tareas, código, fórmulas, tablas, citas, avisos, imágenes, archivos, subpáginas,
  marcadores web y contenido incrustado (YouTube, Vimeo, Loom, Figma, Google Maps, CodePen,
  Spotify).
- **Páginas anidadas** — una página puede contener subpáginas, y al eliminarla se eliminan
  también las que contiene.
- **Arrastrar y soltar** — mueve bloques, anídalos soltándolos en el centro de otro, o suelta
  una imagen o un documento directamente en la página para subirlo.
- **Enlaces públicos** — publica una página (y sus subpáginas) en modo de solo lectura con un
  clic.
- **Markdown de entrada y salida** — importa un archivo `.md` o exporta cualquier página a
  Markdown.
- **Archivos en R2** — subidas de hasta 25 MB, que nunca se guardan en la base de datos.
- **Servidor MCP** — conecta asistentes de IA (Claude Desktop, Cursor, Zed) a tu espacio.
- **Tres idiomas** — inglés, español y portugués, con cambio al instante desde la barra lateral,
  la pantalla de acceso o los **Ajustes del Workspace**.

## Capturas de pantalla

![Editor con portada, columnas, tareas y una tabla](docs/screenshots/es/editor.png)

| Modo oscuro | Menú de comandos `/` |
|---|---|
| ![Editor en modo oscuro](docs/screenshots/es/dark.png) | ![Menú de comandos abierto en el editor](docs/screenshots/es/slash-menu.png) |
| **Código y fórmulas** | **Enlace público** |
| ![Bloque de código y fórmula matemática](docs/screenshots/es/code-math.png) | ![Vista pública de solo lectura de una página](docs/screenshots/es/share.png) |

<details>
<summary>Pantalla de inicio de sesión</summary>

![Pantalla de inicio de sesión](docs/screenshots/es/login.png)

</details>

## Contenido

| # | Sección | Qué explica |
|---|---------|-------------|
| 1 | [Tecnologías](#tecnologías) | Con qué está hecho |
| 2 | [Las tres piezas de Cloudflare](#las-tres-piezas-de-cloudflare) | Qué vas a crear en realidad |
| 3 | [Despliegue](#despliegue) | Tres métodos: elige uno |
| 4 | [Ejecutar en local](#ejecutar-en-local) | Desarrollar en tu equipo |
| 5 | [Almacenamiento de archivos (R2)](#almacenamiento-de-archivos-r2) | Por qué los archivos no van en la base de datos |
| 6 | [Esquema de la base de datos](#esquema-de-la-base-de-datos) | Todas las tablas, en SQL para copiar y pegar |
| 7 | [API](#api) | Todas las rutas HTTP |
| 8 | [Configuración](#configuración) | Variables de entorno |
| 9 | [Model Context Protocol](#model-context-protocol-mcp) | Integración con asistentes de IA |
| 10 | [Notas](#notas) | Decisiones de diseño que conviene conocer |

---

## Tecnologías

| Capa | Producción | Desarrollo local |
|---|---|---|
| **Frontend** | React 18 + Vite 5 + TypeScript | igual |
| **Backend** | Cloudflare Pages Functions (Hono) | Express 5 |
| **Base de datos** | Cloudflare D1 | `better-sqlite3` (archivo SQLite) |
| **Archivos** | Cloudflare R2 | `uploads/` en disco |
| **IA / MCP** | Servidor oficial de Model Context Protocol (`@modelcontextprotocol/sdk`) | igual |

El servidor local es una réplica funcional: mismas rutas y mismos formatos de petición y
respuesta, así que el frontend no nota la diferencia.

---

## Las tres piezas de Cloudflare

Si es la primera vez que despliegas en Cloudflare, esta es la sección importante. Vas a crear
tres cosas, y cada una tiene su función:

| Qué | Servicio de Cloudflare | Función en palabras sencillas | Se crea en |
|---|---|---|---|
| El sitio web | **Pages** | Sirve la app y ejecuta la API. Es el "hosting". | [paso 1.4](#14-crear-el-proyecto-de-pages) |
| Tus notas | **D1** | Una base de datos SQLite. Guarda páginas, bloques y enlaces compartidos. | [paso 1.2](#12-crear-la-base-de-datos-y-el-bucket) |
| Tus imágenes | **R2** | Almacenamiento de objetos, como una carpeta privada de archivos. | [paso 1.2](#12-crear-la-base-de-datos-y-el-bucket) |

Dos de ellas son "bindings" (vínculos): las creas por separado y luego le dices a Pages "esta
variable es esa base de datos". Los nombres son fijos y el código los espera así:

| Variable del binding | Apunta a | Si falta |
|---|---|---|
| `DB` | tu base de datos D1 | no carga nada |
| `BUCKET` | tu bucket de R2 | las subidas devuelven `503` |

---

## Despliegue

Hay tres métodos. Todos terminan con lo mismo funcionando en `https://markflare.pages.dev`.

| | **1. Panel web** ⭐ | **2. Local** | **3. Terminal** |
|---|---|---|---|
| **Para quién es** | la mayoría | quien desarrolla la app | quien automatiza todo |
| **¿Necesita terminal?** | solo para `pnpm install` y compilar | sí | sí |
| **Quién compila la app** | tú, o Pages en cada push | tú | tú |
| **El esquema se aplica** | pegando SQL en una consola web | con `pnpm run db:migrate:all` | con `pnpm run db:migrate:prod` |
| **Los bindings se definen en** | la interfaz de Pages | no hacen falta | un `wrangler.toml` local |
| **Para volver a desplegar** | arrastra `dist/` otra vez, o haz push a Git | — | `pnpm run deploy` |

> **Por qué no hay un `wrangler.toml` en el repositorio** — es a propósito. Si ese archivo
> existe, Cloudflare Pages deja de permitirte gestionar los bindings y secretos desde el panel
> web, y tendrías que mantener el archivo sincronizado. Los métodos 1 y 2 nunca lo necesitan.
> El método 3 crea uno local; lo verás más abajo.

**Ir a:** [1. Panel web](#1-panel-web-de-cloudflare-recomendado) ·
[2. Local](#2-solo-local-sin-desplegar) · [3. Terminal](#3-terminal-cli-wrangler)

---

### 1. Panel web de Cloudflare (recomendado)

> **Tiempo:** unos 15 minutos. **Requisitos:** una cuenta de Cloudflare, y `node` + `pnpm` en
> tu equipo.

#### 1.1. Obtener el código y compilarlo

Elige la variante que prefieras:

**Variante A — compilar tú y subir la carpeta**

```bash
git clone https://github.com/<your-user>/markflare.git
cd markflare
pnpm install
pnpm run build
```

Esto genera una carpeta `dist/`. ¿No tienes `git`? Descarga el código desde
**Code → Download ZIP**, descomprímelo y ejecuta el mismo `pnpm install && pnpm run build`.

**Variante B — conectar con Git y dejar que Pages compile en cada push**

Sube el repositorio a GitHub y, en el paso de creación del proyecto, elige **Connect to Git**
en lugar de **Upload assets**. Cloudflare recompila en cada push, así que no tendrás que volver
a ejecutar `pnpm run build` en tu equipo.

```bash
git remote add origin https://github.com/<your-user>/markflare.git
git push -u origin main
```

#### 1.2. Crear la base de datos y el bucket

Markflare necesita dos piezas de almacenamiento antes de poder funcionar. Crea ambas ahora: las
dos tienen que existir para que la app funcione.

**La base de datos (D1) — aquí viven tus notas.**

Tus páginas, bloques, enlaces compartidos y los metadatos de los archivos. Es una base de datos
SQLite, y por eso una fila de D1 tiene un máximo de 2 MB, algo que importa enseguida.

**Workers & Pages → D1 SQL databases → Create database**

- Nombre: `markflare-db`

**El bucket de archivos (R2) — aquí viven tus imágenes y adjuntos.**

No es opcional ni un detalle menor. Una fila de D1 no admite más de 2 MB, y guardar bytes en
base64 los infla otro ~33 %, así que guardar los archivos en la base de datos te limitaría a
imágenes de ~1,5 MB. Ponerlos en R2 sube ese techo a **25 MB** y deja la base de datos para el
texto, que es lo que mejor hace.

**R2 → Overview → Create bucket**

- Nombre del bucket: `markflare-files`

La primera vez, R2 te pedirá añadir una tarjeta aunque uses el plan gratuito. Ese plan te da
10 GB de almacenamiento, 1 millón de escrituras y 10 millones de lecturas al mes, sin cobro por
ancho de banda: mucho más de lo que usa un espacio personal.

> **Deja el bucket privado.** No actives el dominio público `r2.dev`. Los archivos se sirven a
> través de la app, y un bucket público los expondría directamente, saltándosela.
>
> El nombre en sí da igual, siempre que lo vincules como `BUCKET` en el paso 1.5.
> `markflare-files` es solo el valor por defecto para que puedas copiar y pegar estos pasos.

En [Almacenamiento de archivos (R2)](#almacenamiento-de-archivos-r2) se explica por qué esto se
reparte entre dos servicios y qué hacer si actualizas desde una versión que guardaba los
archivos en la base de datos.

#### 1.3. Crear las tablas

Abre `markflare-db` → pestaña **Console**. Pega cada uno de los cinco bloques siguientes y pulsa
**Execute**, en orden. Después ejecuta una sola vez las sentencias `ALTER TABLE` de
[`0006_page_features.sql`](migrations/0006_page_features.sql) (consulta
[Esquema de la base de datos](#esquema-de-la-base-de-datos)).

Todos los bloques usan `IF NOT EXISTS`, así que puedes volver a ejecutar cualquiera sin riesgo.
El SQL completo también está en [`migrations/`](migrations) por si prefieres aplicarlo desde una
terminal: consulta [Esquema de la base de datos](#esquema-de-la-base-de-datos).

<details>
<summary><strong>Bloque 1</strong> — <code>0001_initial.sql</code>: páginas y bloques</summary>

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
<summary><strong>Bloque 2</strong> — <code>0002_files.sql</code>: metadatos de los archivos subidos</summary>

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
<summary><strong>Bloque 3</strong> — <code>0003_workspace.sql</code>: nombre e icono de la barra lateral</summary>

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
<summary><strong>Bloque 4</strong> — <code>0004_shares.sql</code>: tokens de los enlaces públicos</summary>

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
<summary><strong>Bloque 5</strong> — <code>0005_api_tokens.sql</code>: tokens para el servidor MCP</summary>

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

#### 1.4. Crear el proyecto de Pages

**Workers & Pages → Create application → Pages**

- **Upload assets** (variante A): nombre del proyecto `markflare`, rama de producción `main`, y
  arrastra tu carpeta `dist/` a la zona de subida.
- **Connect to Git** (variante B): elige tu cuenta de GitHub y el repositorio `markflare`, nombre
  del proyecto `markflare`, rama de producción `main`.

Si elegiste **Connect to Git**, define esto en la pantalla de configuración de compilación, porque
no viene rellenado:

- **Build command**: `pnpm run build` ← obligatorio. Si lo dejas vacío, Pages se salta la
  compilación por completo y falla, porque `functions/` necesita sus dependencias instaladas.
- **Build output directory**: `dist`
- **Root directory**: déjalo vacío

Cloudflare detecta `functions/api/[[route]].ts` automáticamente y lo despliega como tu API.

#### 1.5. Conectar los bindings y los secretos

En **Settings → Functions**:

- **Compatibility date** → `2024-09-01`
- **D1 database bindings → Add**:
  - Variable name: `DB`
  - D1 database: `markflare-db`
- **R2 bucket bindings → Add**:
  - Variable name: `BUCKET`
  - R2 bucket: `markflare-files`

En **Settings → Variables and secrets → Add** (usa el tipo **Encrypt**, no Plaintext):

| Variable | Valor |
|---|---|
| `AUTH_USERNAME` | el usuario con el que iniciarás sesión |
| `AUTH_PASSWORD` | su contraseña; usa una fuerte |
| `AUTH_SECRET` | una cadena aleatoria larga; si la cambias, se invalidan todas las sesiones |

Genera `AUTH_SECRET` con:

```bash
openssl rand -hex 32
```

> **Importante:** Pages inyecta los bindings y secretos en el Worker en el **siguiente
> despliegue**. Si el inicio de sesión falla con `503` justo después de añadirlos, fuerza un nuevo
> despliegue: sube un commit vacío o pulsa **Retry deployment** en la última compilación.

#### 1.6. Listo

Tu sitio está en línea en `https://markflare.pages.dev`. Inicia sesión con el `AUTH_USERNAME` y el
`AUTH_PASSWORD` que acabas de definir.

**Dominio propio (opcional):** **Custom domains → Set up a custom domain** y sigue las
indicaciones. Cloudflare emite el certificado automáticamente.

---

### 2. Solo local (sin desplegar)

Úsalo para trabajar en Markflare sin publicar nada en internet. No hay proyecto de Cloudflare, ni
D1, ni R2: el servidor local usa un archivo SQLite y una carpeta en disco.

```bash
git clone https://github.com/<your-user>/markflare.git
cd markflare
pnpm install
cp .env.example .dev.vars      # define AUTH_USERNAME, AUTH_PASSWORD, AUTH_SECRET
pnpm run db:migrate:all        # crea data/markflare.db con el esquema
pnpm run dev                   # Express en :3000 + Vite en :5173
```

Abre <http://localhost:5173> e inicia sesión con las credenciales de `.dev.vars`.

Hay más detalles en [Ejecutar en local](#ejecutar-en-local).

---

### 3. Terminal (CLI `wrangler`)

Este método automatiza todo el despliegue. Como los bindings se gestionan con un archivo de
configuración en lugar del panel web, necesita un `wrangler.toml` local, y por eso el repositorio
no incluye ninguno.

#### 3.1. Compilar

```bash
git clone https://github.com/<your-user>/markflare.git
cd markflare
pnpm install
pnpm run build
```

#### 3.2. Crear la base de datos y el bucket

Son las mismas dos piezas del [paso 1.2](#12-crear-la-base-de-datos-y-el-bucket), y aquí también se
crean desde el panel web.

**La base de datos (D1)** — **Workers & Pages → D1 SQL databases → Create database**, con el nombre
`markflare-db`. Ábrela y copia el **Database ID** (un UUID): lo necesitas en el paso 3.3.

**El bucket de archivos (R2)** — **R2 → Overview → Create bucket**, con el nombre
`markflare-files`. Déjalo privado; aquí tampoco hay motivo para exponerlo.

#### 3.3. Crear un `wrangler.toml` local

En la raíz del proyecto:

```toml
name = "markflare"
compatibility_date = "2024-09-01"
pages_build_output_dir = "dist"

[[d1_databases]]
binding = "DB"
database_name = "markflare-db"
database_id = "PEGA-AQUI-TU-UUID-DE-D1"   # ← el UUID del paso 3.2

[[r2_buckets]]
binding = "BUCKET"
bucket_name = "markflare-files"
```

**No subas este archivo al repositorio**: contiene el UUID de D1 propio de tu proyecto.

#### 3.4. Aplicar el esquema

```bash
pnpm run db:migrate:prod
```

Esto ejecuta `wrangler d1 migrations apply markflare-db --remote`, que lee en orden todos los
archivos de `migrations/` y los aplica en un solo lote.

#### 3.5. Desplegar

```bash
pnpm run deploy
```

Equivale a `pnpm run build && wrangler pages deploy dist`. El proyecto de Pages se crea en el primer
despliegue si todavía no existe.

#### 3.6. Definir los secretos

El despliegue funciona, pero el inicio de sesión no lo hará hasta que añadas los tres valores
`AUTH_*`. También en este método se definen en el panel web: **Settings → Variables and secrets →
Add** (tipo **Encrypt**): `AUTH_USERNAME`, `AUTH_PASSWORD`, `AUTH_SECRET`.

**Dominio propio (opcional):** **Custom domains → Set up a custom domain**.

---

## Ejecutar en local

El entorno local se parece tanto a producción que rara vez necesitas Cloudflare para trabajar en
Markflare.

| Pieza | Producción | Local |
|---|---|---|
| Base de datos | D1 | SQLite en `data/markflare.db` |
| Archivos subidos | bucket de R2 | `uploads/` en disco |
| API | Pages Function | Express en `:3000` |

```bash
pnpm run dev          # ambos servidores, con recarga en caliente
pnpm run dev:server   # solo la API
pnpm run dev:web      # solo el frontend
```

| Script | Qué hace |
|---|---|
| `pnpm run dev` | Express + Vite a la vez |
| `pnpm run build` | comprueba los tipos y compila en `dist/` |
| `pnpm run db:migrate:all` | aplica las migraciones al archivo SQLite local |
| `pnpm run db:migrate:prod` | aplica las migraciones a la D1 remota |
| `pnpm run mcp` | inicia el servidor MCP |
| `pnpm run test:mcp` | ejecuta las pruebas de MCP |

> **¿Actualizas desde una copia antigua?** Los archivos de migración se editan directamente y se
> registran por nombre en `_migrations_applied`, así que una base de datos ya migrada **no**
> recibirá los cambios de esquema. Elimina `data/` y vuelve a ejecutar `pnpm run db:migrate:all`
> para reconstruirla. Esto borra las notas locales que tengas en ella.

---

## Almacenamiento de archivos (R2)

> La creación del bucket y su vinculación se explican en el
> [paso 1.2](#12-crear-la-base-de-datos-y-el-bucket). Esta sección cuenta el porqué de esa
> separación y qué hacer si vienes de una versión anterior.

Las imágenes y los adjuntos nunca entran en la base de datos. En producción van a un bucket de R2;
en desarrollo local, a `uploads/`. La tabla `files` solo guarda metadatos, más una columna `storage`
que indica qué backend tiene los bytes. Las subidas tienen un límite de **25 MB**.

**¿Por qué no usar la base de datos?** Una fila de D1 admite como máximo 2 MB, y base64 infla los
bytes otro ~33 %, así que el techo sería una imagen de unos 1,5 MB, y todas las notas competirían
con esos bytes por los mismos 500 MB del plan gratuito. Separarlos deja D1 para el texto, que es lo
que mejor hace, y permite que el bucket crezca por su cuenta.

**Cuánto cuesta.** El plan gratuito incluye 10 GB-mes de almacenamiento, 1 millón de escrituras y 10
millones de lecturas al mes, y el ancho de banda nunca se cobra. A partir de ahí son 0,015 USD por
GB-mes, así que en la práctica un espacio personal no pasa de 0 USD.

**Una regla que conviene conocer:** el bucket debe seguir siendo privado, y los archivos pasan por
`/api/files/:id`. Esa ruta no exige autenticación a propósito, para que carguen las imágenes de las
páginas públicas compartidas, lo que significa que el bucket de R2 es lo único que separa tus
archivos de internet. No actives `r2.dev`.

### ¿Ya desplegaste una versión anterior?

El esquema antiguo guardaba los bytes de los archivos en una columna `data TEXT`, codificados en
base64. Los archivos de migración se editan directamente, así que la nueva estructura solo llega a
una base de datos **nueva**. Si ya tienes una, ejecuta esto una vez en la consola de D1:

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

Las imágenes que ya estaban en tus páginas darán 404 después, porque sus bytes se eliminaron con la
tabla antigua. Vuelve a subirlas.

---

## Esquema de la base de datos

Todas las migraciones están en `migrations/NNNN_*.sql` y se ejecutan por orden de nombre, cada una
dentro de una transacción. Son idempotentes, salvo las que usan `ALTER TABLE` (ver la nota sobre
`0006` más abajo).

| Archivo | Añade |
|---|---|
| `0001_initial.sql` | `pages`, `blocks` (con `parent_id` + `collapsed`), índices |
| `0002_files.sql` | `files` — solo metadatos; los bytes viven en R2 |
| `0003_workspace.sql` | registro único `workspace` (nombre e icono de la barra lateral) |
| `0004_shares.sql` | `page_shares` — tokens de enlaces públicos con marca `revoked` |
| `0005_api_tokens.sql` | `api_tokens` — tokens para el servidor MCP e integraciones de CLI |
| `0006_page_features.sql` | `pages.deleted_at` (papelera), `is_favorite`, `full_width`, `is_project`, `cover` + índice |
| `0007_block_props.sql` | `blocks.props` — JSON con los ajustes de cada bloque (ancho / alineación / pie de imagen) |
| `0008_token_previews.sql` | Nada nuevo: recorta a su vista previa los tokens de API que se guardaban completos |

> **`0006` es obligatoria antes de desplegar esta versión.** La API ahora filtra por
> `pages.deleted_at`, así que con una D1 que no la haya aplicado todas las peticiones de páginas
> fallan con "no such column". Ejecuta antes `pnpm run db:migrate:prod`. El archivo contiene
> sentencias `ALTER TABLE` simples (SQLite no permite hacerlas idempotentes), así que si aplicas las
> migraciones a mano en el panel web, ejecútalo exactamente una vez. El servidor local repara solo
> una base de datos de desarrollo aplicada a medias (`healSchema()` en `server/db.ts`), por lo que
> `pnpm run dev` no necesita ningún paso extra.
>
> Lo mismo vale para `0007`: las consultas que crean y actualizan bloques ahora leen y escriben
> `blocks.props`, así que ejecuta `pnpm run db:migrate:prod` antes de desplegar.

Para aplicarlas a una D1 remota desde una terminal:

```bash
pnpm run db:migrate:prod     # wrangler d1 migrations apply markflare-db --remote
```

Para aplicarlas a mano en el panel web, usa los cinco bloques del [paso 1.3](#13-crear-las-tablas).

> **Limitación de D1** — SQLite no tiene `ADD COLUMN IF NOT EXISTS`, y D1 no tiene `DROP COLUMN`.
> Cualquier migración futura que cambie la estructura de una tabla debe usar el patrón de
> reconstrucción: crear `_<table>_new` con la nueva estructura,
> `INSERT INTO _<table>_new SELECT ... FROM <table>`, `DROP TABLE <table>` y después
> `ALTER TABLE _<table>_new RENAME TO <table>`, todo el script en una sola transacción.

---

## API

Todo cuelga de `/api`. Las rutas con 🔒 necesitan un token bearer obtenido en
`POST /api/auth/login`, que se guarda en `localStorage` y se envía como `Authorization: Bearer …`.

| Método | Ruta | Auth | Para qué sirve |
|---|---|---|---|
| POST | `/api/auth/login` | — | Obtener un token bearer de 24 h |
| GET | `/api/pages` | 🔒 | Listar todas las páginas |
| POST | `/api/pages` | 🔒 | Crear una página |
| POST | `/api/pages/import` | 🔒 | Crear una página desde Markdown |
| GET | `/api/pages/:id` | 🔒 | Página + bloques ordenados (404 si está en la papelera, salvo con `?include_trashed=1`) |
| GET | `/api/pages/:id/export` | 🔒 | Exportar la página a Markdown |
| PUT | `/api/pages/:id` | 🔒 | Actualizar la página (`title`, `icon`, `parent_id`, `position`, `is_favorite`, `full_width`, `is_project`, `cover`) |
| GET | `/api/pages/trash` | 🔒 | Páginas en la papelera cuya página superior no lo está (también purga las de más de 30 días) |
| DELETE | `/api/pages/trash` | 🔒 | Vaciar la papelera (permanente) |
| DELETE | `/api/pages/:id` | 🔒 | Mover la página y sus descendientes a la papelera (borrado lógico) |
| DELETE | `/api/pages/:id/permanent` | 🔒 | Eliminar en cascada la página, sus descendientes, bloques y archivos |
| POST | `/api/pages/:id/restore` | 🔒 | Restaurar desde la papelera (a la raíz si su página superior sigue en ella) |
| POST | `/api/pages/:id/duplicate` | 🔒 | Copiar una página y sus bloques junto a la original |
| GET | `/api/pages/:id/cascade-count` | 🔒 | Cuántas páginas y bloques eliminaría un borrado |
| POST | `/api/pages/:id/blocks` | 🔒 | Crear un bloque |
| PUT | `/api/blocks/:id` | 🔒 | Actualizar un bloque (cambiar de padre no puede crear ciclos) |
| DELETE | `/api/blocks/:id` | 🔒 | Eliminar un bloque, y su archivo si nada más lo usa |
| PUT | `/api/blocks/reorder` | 🔒 | Reordenar bloques por lotes |
| POST | `/api/files/upload` | 🔒 | Subir un archivo (≤ 25 MB, multipart) |
| GET | `/api/files/:id` | — | Servir un archivo; es pública para que las páginas compartidas muestren imágenes |
| GET | `/api/workspace` | 🔒 | Obtener el nombre y el icono de la barra lateral |
| PUT | `/api/workspace` | 🔒 | Actualizar el espacio de trabajo |
| POST | `/api/pages/:id/share` | 🔒 | Activar un enlace público |
| GET | `/api/pages/:id/share` | 🔒 | Obtener el enlace activo |
| DELETE | `/api/pages/:id/share` | 🔒 | Revocar un enlace |
| GET | `/api/share/:token` | — | Árbol público de un enlace |
| GET | `/api/share/:token/page/:pageId` | — | Página pública dentro de un enlace |
| GET | `/api/auth/tokens` | 🔒 | Listar tus tokens de API/MCP |
| POST | `/api/auth/token` | 🔒 | Crear un token de API/MCP |
| DELETE | `/api/auth/tokens/:id` | 🔒 | Revocar un token |
| GET | `/api/search` | 🔒 | Buscar en páginas y bloques |

`GET /api/files/:id` no exige autenticación a propósito: cualquiera con el enlace puede ver una página
compartida, y sus imágenes tienen que cargar igual. El bucket de R2 sigue siendo privado: es el Worker
quien sirve los bytes.

---

## Configuración

Hay una plantilla en `.env.example`. Cópiala a `.dev.vars` y rellena los valores reales; `.dev.vars`
está en `.gitignore`.

```bash
cp .env.example .dev.vars
```

| Variable | Obligatoria | Descripción |
|---|---|---|
| `AUTH_USERNAME` | sí | El único usuario permitido |
| `AUTH_PASSWORD` | sí | La única contraseña permitida; usa una fuerte |
| `AUTH_SECRET` | sí | Cadena aleatoria larga para firmar los tokens bearer. Genérala con `openssl rand -hex 32`. Cambiarla **invalida todos los tokens emitidos hasta ese momento**, que es justo lo que quieres si alguno se filtra. |
| `markflare_DB_PATH` | no | Cambia la ruta del SQLite local (por defecto `./data/markflare.db`) |
| `MARKFLARE_HOST` | no | Dirección en la que escucha el servidor local (por defecto `127.0.0.1`, solo este equipo) |

**Local** — tanto `wrangler pages dev` como el servidor Express local leen `.dev.vars`.

**Producción** — define los mismos tres valores `AUTH_*` como secretos de tipo **Encrypt** en el panel
de Cloudflare, en **Settings → Variables and secrets**.

---

## Model Context Protocol (MCP)

Markflare incluye un servidor MCP para que los asistentes de IA puedan leer y escribir en tu espacio.
Necesita la tabla `api_tokens` ([bloque 5](#13-crear-las-tablas)).

Genera un token en la app desde **Cuenta y Ajustes → Token de API / MCP** y después:

```bash
pnpm run mcp        # inicia el servidor MCP en stdio
pnpm run test:mcp   # ejecuta las pruebas de extremo a extremo
```

Puede importar contenido Markdown y archivos `.md` como páginas, listar tus páginas y ver su jerarquía,
y buscar en páginas y bloques.

La configuración de cliente para Claude Desktop, Cursor y Zed está en
[`mcp/README.md`](mcp/README.md) (en inglés).

---

## Notas

- **Autenticación** — un solo usuario. Tokens bearer HMAC-SHA256 de 24 h, comparaciones en tiempo
  constante e inicio de sesión limitado a 5 intentos por minuto por IP.
- **CORS** — solo mismo origen; el frontend y `/api` comparten host.
- **Claves foráneas** — D1 las aplica por defecto; el servidor local las activa con
  `PRAGMA foreign_keys = ON`.
- **Tokens de API** — el token completo se muestra una sola vez, al crearlo; la base de datos solo
  guarda una vista previa. Un token de API no puede crear, listar ni revocar tokens.
- **Cabeceras de seguridad** — `public/_headers` define una Content-Security-Policy y las cabeceras
  habituales en Pages. Un proveedor nuevo de contenido incrustado necesita su origen en `frame-src`.
- **Enlaces públicos** — tokens de 128 bits, regenerados en cada reactivación. Las peticiones de los
  visitantes se limitan al árbol de descendientes del enlace, así que no se puede subir a páginas
  superiores.
- **Eliminar páginas** — eliminar una página en cascada también borra sus bloques, los archivos que
  usaban y los objetos de R2. Un archivo solo se elimina cuando ningún bloque apunta ya a él, así que
  las imágenes duplicadas no se rompen al borrar una de las copias.

---

## Decisiones técnicas

- **pnpm** — es el gestor de paquetes de todo el proyecto (el lockfile es `pnpm-lock.yaml`), por su
  resolución estricta sin dependencias fantasma, su almacén direccionable por contenido que ahorra
  disco entre proyectos y sus instalaciones más rápidas. `pnpm.onlyBuiltDependencies` en
  `package.json` autoriza los pocos paquetes que necesitan scripts de compilación (`better-sqlite3`,
  `esbuild`, `sharp`, `workerd`). Como Pages ejecuta `npm install` por defecto en un proyecto pnpm,
  `package.json` declara `"packageManager": "pnpm@10.11.1"` para que Corepack elija pnpm
  automáticamente. Todos los comandos de este README son `pnpm …`, nunca `npm …`.
- **Sin `wrangler.toml` en el repositorio** — consulta [Despliegue](#despliegue).

---

## Licencia

MIT.

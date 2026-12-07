# Paperbloc · a Paperbits clone (educational)

> **Give your users a builder, not a ticket queue.** Paperbloc is a drag-and-drop content builder for web pages, forms and email templates, the kind of thing a SaaS embeds so non-technical users can make content themselves.

![Paperbloc landing page with the interactive block canvas](docs/screenshots/landing.png)

## What the original does

[**Paperbits**](https://paperbits.io) is an open-source drag-and-drop content builder that developers embed in their own web apps. It lets users with no technical skills create web pages, input forms, email templates and more. I found it on [BetaList (US startups)](https://betalist.com/startups/paperbits).

> ⚠️ **Educational clone.** This is a learning project inspired by Paperbits. It is not affiliated with, endorsed by or connected to Paperbits or its makers. All code, copy, illustrations and the "Paperbloc" brand were written from scratch for this project. No logos, images or text were copied.

## Live demo

**https://paperbits-clone.vercel.app** (to be imported on Vercel; see [Deploy](#deploy-to-vercel))

No sign-up is needed. Each browser gets its own private workspace that starts with three demo designs: a café landing page, a workshop RSVP form with sample responses, and a product-update email.

## Features

**The studio (the core product)**
- 🧱 **14 blocks** in three groups (Layout, Content, Form): hero, heading, paragraph, button, picture, features grid, quote, divider, spacer, text field, long answer, checkbox, dropdown and submit.
- 🖱️ **Real drag and drop**: drag from the palette to any position, or drag blocks on the canvas to reorder them. You can also tap a block to add it (mobile) or use the keyboard (⌥↑/↓ to move, Del to remove).
- 🎛️ **Inspector**: edit text, links, heading size, alignment, field keys, placeholders, required flags and dropdown options. Move, duplicate or delete the selected block.
- 🎨 **Themes**: 4 palettes (Paper, Tomato, Midnight, Mint), 3 font styles and a corner-radius slider, all applied live.
- ↶ **Undo/redo** (⌘Z / ⇧⌘Z), with typing grouped into one step, plus **debounced autosave**.
- 📱 **Device preview** (desktop / mobile, or a 600px email frame) and a **Preview** switch that makes forms usable inside the editor.

**Outputs**
- 🗞 **Pages and forms publish** to a live `/p/<slug>` URL, with a copy-link button and an `<iframe>` embed snippet.
- 📝 **Form responses** are validated on the server (required fields, email format), stored, shown in a **Responses** table and downloadable as CSV.
- 💌 **Email templates export as inbox-safe HTML**: nested `role="presentation"` tables with inline styles. Pages export as standalone HTML too.

**The landing page**
- An interactive hero canvas. Paper blocks float around and dodge your cursor, and you can **drag and throw** them. **Scrolling assembles** them into a web-page layout, and so do double-clicking and the "Assemble the page" button.
- Mono HUD labels show live cursor coordinates, the state and a layout-match meter, with a "Scroll to continue" cue.
- Lenis smooth scrolling, fade + rise + blur reveals, word-by-word headline reveals, a clip-path wipe on the code card and marquee strips.
- Spring tilt on bento tiles, magnetic buttons, sliding pill tabs and View Transitions between pages and tabs, under a frosted nav that shrinks as you scroll.
- Respects `prefers-reduced-motion` (the canvas renders a static, assembled layout and animations are switched off).

## Screenshots

| Studio | Your designs |
|---|---|
| ![Studio editor](docs/screenshots/studio.png) | ![Projects dashboard](docs/screenshots/projects.png) |
| **Email editor (600px frame)** | **Published form, after submitting** |
| ![Email editor](docs/screenshots/email-editor.png) | ![Form submitted](docs/screenshots/form-submitted.png) |

<img src="docs/screenshots/mobile.png" alt="Mobile landing page" width="300">

## Tech stack

- **Client:** React 18, TypeScript, Vite, React Router, Lenis, a hand-written Canvas 2D physics hero, the View Transitions API and plain CSS (no UI kit).
- **Server:** Node 24, Express 4 and TypeScript. It uses **SQLite via Node's built-in `node:sqlite`**, so there is no native build step. The database lives at `/tmp/paperbloc.db` by default, and the server falls back to an in-memory store if SQLite is unavailable.
- **Tests:** Vitest and Supertest (API flows, validation, workspace isolation and HTML escaping).
- **Deploy:** Vercel: a static Vite client and one Express Vercel Function (`api/index.ts`) behind `/api/*`.

```
paperbits-clone/
├── client/               React + Vite app (landing, projects, studio, published pages)
│   └── src/components/HeroCanvas.tsx   interactive block physics hero
├── server/               Express API (default export in src/app.ts)
│   ├── src/db.ts         node:sqlite store + per-workspace seeding
│   ├── src/render.ts     HTML / email-table export
│   └── tests/            vitest + supertest
├── api/index.ts          Vercel Function entry (imports the Express app)
└── vercel.json           build the client, serve client/dist, /api/* to api/index.ts
```

### API

| Method | Path | What it does |
|---|---|---|
| GET | `/api/health` | Health check and store driver |
| GET | `/api/templates` | Starter templates |
| GET/POST | `/api/designs` | List your workspace's designs or create one (`kind` or `template`) |
| GET/PUT/DELETE | `/api/designs/:id` | Read, upsert or delete a design |
| POST | `/api/designs/:id/publish` | Publish a page or form and return its `/p/<slug>` |
| GET | `/api/designs/:id/export` | Download standalone HTML (email = table HTML) |
| GET | `/api/designs/:id/submissions` | Form responses |
| GET | `/api/public/:slug` | A published design (public) |
| POST | `/api/public/:slug/submissions` | Submit a published form (JSON or form-encoded) |

Workspaces are identified by an `x-workspace` header (a random id that each browser stores locally). Block types and props are whitelisted on the server, and all exported HTML is escaped, with `javascript:` links stripped.

## Run locally

```bash
npm install
npm run dev          # API on :8787 and Vite on :5173 (proxying /api)
npm test             # server tests
npm run typecheck
```

Requires Node 22.13+ (Node 24 recommended) for `node:sqlite`. Copy `.env.example` to `.env` if you want to change `DB_PATH` or `PORT`. Everything is optional.

## Deploy to Vercel

1. Import `payaswini126/paperbits-clone` in Vercel and name the project **paperbits-clone**.
2. **Framework Preset:** Other (or whatever Vercel shows; `vercel.json` sets `"framework": null`). **Root Directory:** `./` (leave it empty; do not pick `client` or `server`). Leave the build, output and install overrides off.
3. **Environment variables:** none are required.
4. Deploy. `vercel.json` installs with `npm install`, builds only the client (`npm run build`) and serves `client/dist`. The Express app runs as one Vercel Function, `api/index.ts`, which imports `server/src/app.ts`. `/api/*` is rewritten to that function (Express still sees the `/api/...` path), and every other path falls back to `index.html`.

> Note: Vercel functions have an ephemeral `/tmp`, and separate instances do not share it. The client keeps a local copy of each design and re-syncs it (the PUT is an upsert) if an instance does not know it, so the demo keeps working. A production version would use a hosted database such as Postgres or Turso.

## Credits

- Original product: [Paperbits](https://paperbits.io), found via [BetaList](https://betalist.com/startups/paperbits).
- Clone built by **Payaswini N** for learning and as a portfolio piece. MIT licensed (my code only).

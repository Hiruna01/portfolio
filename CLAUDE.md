# Portfolio

Hiruna Dilmith's personal portfolio. It is one page (`app/page.tsx`): who Hiruna is, experience, projects, writing, and videos and talks, with an AI agent in a chat widget in the bottom-right corner that answers as Hiruna from the site's own content. Each project also has its own page. The old `/about`, `/projects`, `/articles` and `/content` pages redirect to their part of the home page (`redirects` in `next.config.ts`).

@AGENTS.md

## Before calling a change done

Run `npm run lint`, `npx tsc --noEmit` and `npm run build`. The build catches Cache Components mistakes that lint and tsc do not. Hosting target is Vercel. Functions run in Singapore (`sin1`, set in `vercel.json`) because the Supabase database is in `ap-southeast-1`; move both together.

## Layout notes

- `prototypes/` holds design references: the three original static HTML prototypes, `redesign.html` (the mock-up the current single-page design was built from), `worlds.html` (the gallery the hero and footer scenes were ported from, with `worlds-engine.js` and `worlds-scenes.js`; the site's own copies have been refined since) and `website-main/` (the source of the reference site the redesign follows, reference only, never copied). Keep them; don't import from them. tsc and ESLint skip the folder.
- Edit files with the Edit tool or a script that rewrites in place, not `sed -i`: the dev server's watcher lost track of `app/globals.css` after `sed -i` replaced it, and served the old styles until restarted.

## Content and data

Content lives in Postgres and is edited at `/admin`. The files in `content/` only seed a new, empty database.

- Tables: `items` (projects, articles and content as JSON documents with a position), `settings` (`profile`, `agent`, `pond` and `scene`), `sessions`, `attempts` (rate-limit counters), `audit` (activity log). The schema is created automatically on first connection; see `SCHEMA` in `lib/db.ts`. There is no migration tool yet, so a schema change needs a manual `ALTER` or a new idempotent statement there.
- With `DATABASE_URL` set the site uses that Postgres: Neon addresses (`*.neon.tech`) go through `@neondatabase/serverless`, anything else (Supabase) through `postgres` (postgres.js, prepared statements off, SSL required except on localhost). For Supabase on Vercel use the transaction pooler (port 6543). Without `DATABASE_URL`, local development uses PGlite files in `.data/`. On Vercel a missing `DATABASE_URL` is an error.
- Every table has row-level security on with no policies, so Supabase's public Data API cannot read or change them; the site connects as the owner and is unaffected. Keep this for any new table.
- PGlite allows one instance on its files; a second one corrupts them (it happened twice, 21 and 22 November). Next 16's dev server runs helper workers that load `lib/db.ts` afresh ("use cache" probes and dev validation as worker threads, `generateStaticParams` as a jest-worker child process without `JEST_WORKER_ID`). `inHelperWorker` in `lib/db.ts` keeps them on the starter content, and `.data/pglite.lock` (the real process id) makes a second server fail with a clear error. Keep both when changing database code. A damaged `.data/pglite` was repaired by running `pg_resetwal -f` (PostgreSQL 18) on a copy.
- `next build` without `DATABASE_URL` renders pages from the seed files, because the file database cannot be opened by several build workers at once.
- Public pages and the agent read through the cached getters in `lib/store.ts` (`getProjects` and so on), all tagged `content`. Every admin save calls `updateTag("content")`, so changes show immediately.
- Every record is validated with its zod schema on write and again on read. A row that fails validation is skipped, not rendered.
- To add a field: add it to the schema in `lib/schemas.ts`, the type in `lib/types.ts`, and the form definition in `lib/admin-forms.ts`.
- The home page reads extra profile fields: `role`, `photo` (an upload), `location` (name, city, coordinates, time zone: the globe and the footer clock), `experience` (one `Name | Role | Period | Description | Link` per line in the admin) and `hobbies` (up to five, each animated on hover by `kindOf` in `components/home/hobbies.tsx`: one about meeting people, else the first, draws the "say hi!" arrow; hiking plants a flag; cricket bowls a ball; others hop). Profiles saved before these existed fall back to the seed's values (`withDefaults` in `lib/profile.ts`).
- Intro paragraphs can hold markers that the page turns into interactive pieces: `{location}` (the place card with the globe), `{project:id}` (the project's name with a preview card) and `{ask:words}` (words that open the chat; pointed at, a light sweeps through them, a typing bubble rises at their end and the launcher lifts and listens, through the `chat:peek` event). `introParts` splits them; `plainIntro` turns them back into words for the agent. A saved intro without markers shows as plain text, so add them at `/admin/profile`.
- A project's `icon` is the small square beside its name (`ProjectMark` in `components/home/marks.tsx`): an upload, or an SVG in `public/icons/` given by its path (`/icons/maintenx.svg`). The six there were redrawn from the logo in each project's own image (Hiruna's choice from `prototypes/project-icons.html`); TutorAgent's cap was made up. Draw new ones as a 24 unit square with the tile to the edges and one bold shape, since they show at 20px. Without an icon the first letter shows on a grey square.
- A project's `tagline` (60 characters at most, about 45 fits on one line) sits beside its title on the home page; `description` is for the hover card and the project's page, and stands in, cut to fit, when there is no tagline.
- Article and post titles pass through `plainTitle` in `lib/schemas.ts` on read and write: "bold" made of Unicode maths letters becomes plain letters, and emoji are dropped.
- An article marked "Still being written" (`draft`) shows in Writing with a Soon badge and no link, and is left out of the agent's lists and search.
- The `featured` flag is still accepted on read but no longer edited or used.
- Any item can be hidden: the "Hide from the site" box in its form, or Hide/Show in the admin list (`setHiddenAction`). The cached getters (`getProjects` and so on) and `searchContent` leave hidden items out, so they are gone from the home page, the project pages (404) and the agent, but stay in the admin, which reads through `readProjects` and so on. Read public content only through the cached getters, or the filter is skipped.
- Each project has its own page at `/projects/[id]` (`app/projects/[id]/page.tsx`), opened from its row on the home page, its preview card in the intro, and the chat's project rows. It shows the preview scaled up, the `details` field as limited Markdown (headings allowed there, via `Markdown long`), then `media` (pictures and videos), the stack, and links to the previous and next project. `details` is not shown on the card; the agent reads it too.
- A project's `media` is a list of images and videos, entered in the admin one per line as `address | caption`, with image uploads. Videos are YouTube or Vimeo links, embedded through `youtube-nocookie.com` and `player.vimeo.com`, or direct .mp4/.webm/.mov files; `lib/media.ts` decides which. A Vercel request body is capped around 4.5 MB, so large images go up a few at a time.
- Videos and talks are rows (`PostRows` in `components/home/posts.tsx`). Clicking one opens a detail popup (a native `<dialog>`) with the post's `details`, and the address becomes `/#id`, so links to that address (the agent's source links use it) open it. The 16:9 thumbnail shows in the popup and in the card that follows the pointer; without an uploaded `thumbnail`, one is drawn from the title in the platform's colour. Platform icons and colours are in `components/icons.tsx`. Posts saved before the `platform` field existed keep it at the start of `meta` ("YouTube, 21 min"); `postWhere` in `lib/content.ts` reads both forms.
- A project's category shows on its own page.
- Item ids are unique across projects, articles and content, because the agent looks items up by id alone. An id cannot be changed after creation.
- List order is the `position` column, changed with the up and down arrows in the admin.

## The agent

Built on LangGraph.js with Claude through `@langchain/anthropic`. Code is in `lib/agent/`.

- `graph.ts` defines the graph: `guard -> agent <-> tools`, with `guard -> redirect` for off-topic questions. It also holds the agent's system prompt and the guard prompt.
  - guard: `claude-haiku-5-5` answers "portfolio" or "other". Off-topic questions get a fixed reply from the redirect node and never reach the main model. If the guard errors, the question goes through. It can be switched off in the admin.
  - agent: the main model with the tools bound.
  - tools: LangGraph's `ToolNode`.
- `tools.ts` defines the tools. All are read-only.
  - Data tools read the database: `list_projects`, `get_project`, `list_articles`, `list_content`, `get_profile`, `get_contact`, `search_portfolio` (Postgres full-text search, `searchContent` in `lib/store.ts`).
  - Display tools decide what the visitor sees: `show_projects`, `show_articles`, `show_content`, `show_contact`, `suggest_followups`. They take ids only; the server loads the records and sends them as cards, so the model cannot invent a card's contents.
- `index.ts` has `runAgent` (streams the graph to the browser), `runDemo`, `loadContext`, `publicError` and model setup.
- The system prompt contains no site content. The agent learns what exists only through tools. Hiruna asked for this explicitly; do not put a content index back in the prompt.
- The prompt's core rules are fixed in `graph.ts`. The admin's extra instructions are appended below them and told not to override them. Keep it that way.
- Conversation history is sent by the browser with each question. There is no server-side memory, no checkpointer and no tracing (Hiruna's choices).
- The route streams newline-delimited JSON events: `step`, `text`, `clear`, `ui`, `followups`, `sources`, `demo`, `error`, `done`. See `ChatEvent` and `UiBlock` in `lib/types.ts`. Change the server and `components/chat-widget.tsx` together.
- In the chat, `ui` blocks render as compact rows in `components/chat-blocks.tsx`. A project row's thumbnail is the real `ProjectPreview` scaled down. Answer text is rendered as limited Markdown by `components/markdown.tsx`: emphasis, lists, links and inline code only, never raw HTML.
- Settings come from the `agent` row in `settings`, edited at `/admin/agent`: on/off, question screening, model (allow-list in `AGENT_MODELS`), effort, answer length limit, suggested questions, extra instructions and the per-visitor rate limit.
- Visitors cannot choose a model. A picker was built and removed at Hiruna's request; the model is only the admin's setting.
- One question is capped at 16 graph steps (`RECURSION_LIMIT`). The chat rate limit is counted in the `attempts` table.
- The server-side refusal fallback is sent for every model except Haiku, which does not support it.
- Demo mode: with no `ANTHROPIC_API_KEY` the route answers from the same database search and a template, and still shows cards. The chat shows a notice.
- On 8 December the graph answered a real question through the widget with the live Claude API (four project rows and follow-ups).
- To test the graph without the API, pass fake models as the last argument of `runAgent`.
- The API key lives only in the server environment. It is never shown or editable in the admin, never in client code, never committed.
- The agent must not be given tools that write, or that reach outside the site, without asking Hiruna first.

## The project drafter

An admin-only helper that drafts a new project from a public GitHub repository. Code is in `lib/drafter/`; it is deliberately separate from the chat agent (Hiruna's decision), because it reaches outside the site and its input is untrusted.

- On `/admin/projects/new`, `ProjectDrafter` (`components/admin/project-drafter.tsx`) puts a "Draft from GitHub" box above the form. `draftProjectAction` in `app/admin/actions.ts` calls `requireAdmin()`, allows 20 drafts an hour (the `draft` bucket in `attempts`), and logs each draft. It saves nothing: the admin reviews the marked fields and saves with the form's own button.
- On a project's edit page the same box is "Refresh from README", prefilled with the project's GitHub link. A refresh rewrites the text fields but keeps the id, date, pictures and videos, featured flag, preview window and backdrop, and the live link unless the repository names a homepage. Without a key it keeps the saved title, description, status and write-up. Only fields whose value changed are marked.
- `github.ts` accepts only `https://github.com/<owner>/<repo>`, calls only `api.github.com`, rejects private repositories, strips images and badges from the README and caps it at 40k characters. Public repositories only; there is no `GITHUB_TOKEN`.
- `index.ts` is a fixed flow, not a tool loop: fetch, one structured-output call (`client.beta.messages.parse` with `betaZodOutputFormat`, the admin's model from `/admin/agent` at effort `medium`), trim to the project schema, and one retry with the problems if it still fails. LangChain's `withStructuredOutput` is not used because it forces a tool call, which Opus 5.5, Sonnet 5.5 and Fable 5.2 reject.
- The id, GitHub link, live link (the repository's homepage) and date come from GitHub, never from the model, so a README cannot put its own link on the site. The README is passed as data inside `<readme>` tags and the prompt says not to follow instructions in it.
- It fills every field except pictures and videos, featured, preview window and backdrop, including a text card preview. Without `ANTHROPIC_API_KEY` it fills only what the repository's details give.
- To test without the API, pass a fake `Generate` function as the second argument of `draftProject`.
- It has only been run with a fake model, not yet against the live Claude API.

## Design rules

The current design follows the reference site in `prototypes/website-main` (Hiruna's choice, December 2026), built from the `prototypes/redesign.html` mock-up. Keep to these unless asked otherwise.

- One page, one column 640px wide (`.column` in `globals.css`), with a generous top margin (`.home`). The intro is 16px in a 33rem measure, so its lines run about 65 to 75 characters. Spacing steps are multiples of 8px, and every block is `--gap` (64px) from the next.
- The identity (`components/home/identity.tsx`): photo, name and role on the left; copy email, the profile's links and the theme switch on the right. It is sticky and docks into a slim header as the page scrolls (the photo shrinks, the role fades, a soft blur comes up behind it). There is a profile photo again (Hiruna supplied it): `profile.photo`, `/me.webp` by default.
- Sections are Experience, Projects, Writing, and Videos and talks, each a quiet 13px heading in `--soft` with a count (`--soft` is already at the 4.5 to 1 contrast limit, so do not lighten it). Project names are medium weight; article and video titles are regular (`.row-title`), and platform icons in rows are grey. "Soon" and "Building" are quiet grey words. Rows have dotted leaders to a date, a highlight that slides to the row under the pointer, and an arrow that slides in at the end (`components/home/hover-list.tsx`). Over Projects and Videos a card with the preview follows the pointer.
- Preview cards open under a link in a sentence (`components/home/preview.tsx`, `.preview-card` in `globals.css`): after a 180ms pause on hover, at once on keyboard focus or a tap, rising 4px out of a faint blur, closing quickly. These timings are the reference's.
- The place card holds a dotted WebGL globe (`components/globe/globe.tsx`, sums in `lib/globe.ts`). It turns twice and flies in to the location; then the reader can drag it and zoom toward the pointer down to the coast, where the city is labelled. Land comes from two masks in `public/map/` drawn from Natural Earth by `node scripts/land-masks.mjs` (re-run it, with a new box in `PLACE` and `PLACE_BOX`, if the location moves far). The footer clock's card shows the visitor's time and both places on the same globe. The globe's code and masks load only when a card first opens.
- The "say hi!" arrow (`components/home/hobbies.tsx`, `sayHiPath`) follows the reference: one smooth stroke that sags below the words, sweeps out into the right margin and curls up under the contact links, an open head, then "say hi!" in Caveat beside it. It is a portal on the body and follows the links as the page scrolls.
- Fonts: Geist for text (Hiruna's choice, replacing Arimo), Geist Mono with `tabular-nums` for metadata (counts, dates, the clock, tags: `.meta`), Caveat for handwriting (notes, the arrow).
- Colours are CSS variables in `app/globals.css`, exposed to Tailwind as `bg-bg`, `text-strong`, `text-body`, `text-soft`, `border-line`, `border-dash`, `bg-chip`, `bg-hover`, `bg-raise`, `text-ok`, `text-warn`, `text-accent`. Cards are raised with `--shadow-raised` / `--shadow-float` (a hairline plus a soft shadow), not dashed outlines. The accent is one blue, used sparingly (links' hover, the arrow, notes, focus, lit rows); do not add a second accent. The pixel scenes are the one agreed place for full colour. Dark mode swaps the variables under `[data-theme="dark"]`, so don't add `dark:` variants.
- The chat is a widget (`components/chat-widget.tsx`): a launcher in the bottom-right corner ("Ask Hiruna", `/` or Cmd+K), opening a 392px panel (full screen on phones) with the composer (`PromptInput`, with dictation), suggested questions, results as compact rows (`ChatResults` in `components/chat-blocks.tsx`, laid out by container width), follow-ups, and "Show on page", which scrolls to the matching rows and lights them. Agent answers are a sentence or three; the results carry the details. It is on every public page and not in the admin. Next's development badge is moved to the bottom left so it does not cover the launcher.
- The launcher shows SmoothUI's AI Orb Face (`components/smoothui/`, MIT; what was trimmed and changed is in its `README.md`), not Hiruna's photo (Hiruna's choice). Two poses were added to it, `excited` (sparkle eyes) and `love` (heart eyes). The eyes follow the pointer; it gets excited when the button is hovered or focused, or when "ask it anything" is pointed at, makes heart eyes while "meeting new people" is (both through the `chat:peek` event, `peekChat` in `components/eggs/registry.ts`), and thinks, then speaks, if the panel is closed while an answer is coming. The orb is retinted to the accent blue to keep one accent. The panel's header shows the face too, acting out the turn (listening while typing, thinking, speaking, then done, blocked, or love after thanks or kind words, for two seconds).
- Pixel scenes (`components/scene/`) fill the hero's margins (`.scene-hero`) and the space under the footer (`.scene-foot`) on the home page only. There are eight, listed in `lib/scenes.ts`: Ringed world, Mount Fuji, Aurora fjord, Giza, Rome, Blue and green, Sunken city and Santorini. Hiruna had the Sri Lankan scenes, the Greek vase and the sky islands removed; do not bring them back unasked. Each is one file in `art/` with `still` (painted once), `live` (each frame) and `hero`, in day and night palettes that follow the theme. To add one: its file in `art/`, a line in `SCENES`, and its import in `scene-canvas.tsx`.
- `engine.ts` paints each scene into a small buffer, matches it to a short palette with ordered dithering, and fades its top into the page. The sky and clouds melt over a long uneven border; solid things (peaks, the moon) keep their shape. The page colours it fades to are `PAGE` in `lib/scenes.ts`, so change them with `--bg`. The art never sits behind text. It runs at about 12 frames a second, only on screen, and holds still under reduced motion. On phones the chat launcher shrinks to its face while the footer scene shows (`data-scene-near`).
- `/admin/scene` chooses one scene or a new one each day (by the profile's time zone), which take turns, hero and footer on or off, colour or greys, and movement. With nothing saved, `defaultSceneSettings` in `lib/schemas.ts` applies (Ringed world).
- There is no koi pond behind the pages any more (Hiruna's choice). The pond comes back only as an Easter egg (the Konami code), with the admin's settings from `/admin/pond`, which stays.
- Easter eggs (`components/eggs/`): the list and found state (localStorage) are in `registry.ts`, the toast, footer counter and list in `egg-ui.tsx`, page-wide ones (typed words, Konami, shake, select the name, copy, leave the tab, offline, print, console, screensaver after a minute or Z) in `page-eggs.tsx`; others live with their part of the page (photo wave and rate limit, LinkedIn dodge, tea on the globe, zooming to the city, hobbies, Soon hard hats, slow motion with Shift, the clock, prompt injection in the chat). Typing "eggs" opens the list. Respect reduced motion in all of them.
- The theme switch is `ThemeToggle` (`components/ui/theme-toggle.tsx`), the "Eclipse" icon Hiruna picked, with the circular reveal (`switchTheme` in `lib/theme.ts`).
- Icons come from `lucide-react`; brand logos (GitHub, LinkedIn, X, platforms) are inline SVGs in `components/icons.tsx`.
- Entrance: each paragraph, heading and row rises out of a faint blur 25ms after the one above (`.arrive`, with its place in `--i`, worked out in `app/page.tsx`). Its fill mode is `backwards` on purpose: a leftover filter would trap the fixed arrow and pointer card inside the section.
- The animated project previews are plain CSS classes prefixed `pv-` in `globals.css`, on a shared 8 second loop, and fill the card. A "Screenshot or GIF" preview is the image itself, edge to edge, with no gradient behind it (Hiruna's choice). Previews are 16:9 everywhere, because the project images are. A project's `backdrop` is no longer drawn or edited; it is still written because versions deployed before December 2026 require it. Respect `prefers-reduced-motion`.
- Copy is plain and first person. No all-caps labels.

## Working with Hiruna

- Hiruna is an AI engineer and wants this site to show a different, agentic way of presenting a portfolio. Favour changes that make the agent more useful over adding more static pages.
- Ask before building when a request is open-ended; Hiruna prefers to choose between options, ideally shown as something to look at (a static mock-up in `prototypes/` served by the `mockup` launch config works well).

## Admin and security

One admin, no sign-up, no second factor yet (Hiruna chose to leave it for later). These rules are the security model; do not weaken them without asking.

- Credentials: `ADMIN_USERNAME` and `ADMIN_PASSWORD_HASH` (scrypt, made with `npm run admin:hash`) in environment variables. Never put a password or hash in source code.
- Sessions: a random token in an httpOnly, SameSite=Strict cookie (`__Host-admin_session` in production). The database stores only the token's SHA-256 hash. Sessions last 8 hours; sign-out deletes the row.
- Every admin page calls `requireAdmin()` first, and every server action in `app/admin/actions.ts` calls it too. Server actions are public endpoints, so the page check alone is never enough. `proxy.ts` is only a fast pre-check on the cookie's presence.
- Login is rate limited: 5 failures per IP and 30 overall per 15 minutes. The check always runs the password hash and returns the same message for a wrong username or password.
- All saved data goes through the zod schemas. Links must be `https://`, `http://`, a path starting with `/`, or `#`. Content is always rendered as text by React; never use `dangerouslySetInnerHTML` with saved content.
- Uploads: PNG, JPEG, WebP or GIF only (GIF added for animated card previews), identified by file signature, 4 MB limit, stored under a random name. On Vercel they go to Blob storage: a connected store sets `BLOB_STORE_ID` and signs in with Vercel's OIDC token (no `BLOB_READ_WRITE_TOKEN`, which Vercel suggests revoking); `lib/uploads.ts` accepts either; locally to `public/uploads/`.
- Security headers, including the content security policy, are set in `next.config.ts`. Frames are allowed only from `www.youtube-nocookie.com` and `player.vimeo.com`, and media from https addresses, for videos on project pages. The microphone is allowed for this site only (`microphone=(self)`), for dictation in the chat. `/admin` is `noindex` and `no-store`.
- Admin pages set `instant = false` (the panel layout and every page under it, so navigations between admin pages are not validated as instant either) and call `connection()` through `requireAdmin`, so they are never prerendered.
- The activity log records sign-ins, failed sign-ins and every change.
- `.env.local` holds a generated local test login. It must be replaced before deploying.

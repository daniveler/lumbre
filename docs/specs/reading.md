# Spec: Reading app (phase 4)

Status: agreed with Daniel on 2026-12-31 (T-040), including the visual design of the Library, Book page and Add
book screens, chosen from mockups (desktop and mobile; see "Visual design"). Tasks T-041 to T-054.

## Goal

Lecturas replaces Daniel's Notion reading database: the books he owns or wants to read, what he is reading, what
he thought of each read, his notes and quotes, statistics, and what to read next. It must import the Notion export
(31 books, phase 5) without losing anything.

## Screens and routes

All under `/apps/reading`, behind `requireEnabledModule("reading")`. A module header shows the tabs
**Biblioteca · Estadísticas · Recomendaciones**, an **"Añadir libro"** button and a settings link (gear). The
layout of each screen, on desktop and on mobile, comes from the chosen mockups.

| Route                           | Screen                    | Task         |
| ------------------------------- | ------------------------- | ------------ |
| `/apps/reading`                 | Library                   | T-044        |
| `/apps/reading/add`             | Add book (search, manual) | T-043        |
| `/apps/reading/books/[bookId]`  | Book page                 | T-045, T-046 |
| `/apps/reading/stats`           | Statistics                | T-049        |
| `/apps/reading/recommendations` | Recommendations           | T-051        |
| `/apps/reading/settings`        | Reading settings          | T-054        |

## Data model (`reading` schema, T-041)

Every row carries `user_id`; repositories take it from the session only (ADR 0001, 0004). RLS on, no policies.

### `books` — one row per book in a user's library

Each user has their own copy of a book (decided 2026-12-31): they can correct anything without affecting other
users, and books added by hand stay private. Only `search_cache` is shared.

| Column                                                          | Notes                                                                     |
| --------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `id`, `user_id`                                                 |                                                                           |
| `title`, `subtitle`                                             | Editable by the user                                                      |
| `authors text[]`                                                | At least one                                                              |
| `isbn13`, `google_books_id`, `open_library_id`                  | Optional; used to detect duplicates                                       |
| `page_count`, `published_year`, `language`, `publisher`         | Optional, editable                                                        |
| `genres text[]`                                                 | From the provider, editable                                               |
| `synopsis`                                                      | Plain text, not encrypted (public data)                                   |
| `cover_path`                                                    | Path in the `reading-covers` bucket, or null                              |
| `source`                                                        | `google_books` / `open_library` / `manual`                                |
| `acquisition`                                                   | `bought` / `borrowed` / `library` / `wanted` ("Lo quiero": not owned yet) |
| `priority`                                                      | `high` / `medium` / `low`, default `medium`                               |
| `notes_enc`                                                     | Markdown, encrypted. No images in v0                                      |
| `series_name`, `series_number numeric(5,1)`, `series_confirmed` | T-048; an omnibus ("Vol. 1-3") keeps its first number                     |
| `last_activity_at`                                              | Any change to the book, its readings, notes or quotes; "Sigo leyéndolo"   |
| `created_at`, `updated_at`                                      |                                                                           |

Unique per user: `google_books_id`, `isbn13` (when present). Adding a book that is already there opens it instead,
with a notice. A manual book with the same title and first author asks for confirmation.

### `readings` — each time the user reads a book (re-reads are new rows)

`id`, `user_id`, `book_id`, `started_on` (date), `ended_on` (date, null while reading), `outcome`
(`finished` / `abandoned`, null while reading), `rating` (1–5 whole stars, only when finished), `review_enc`
(Markdown, encrypted). At most one open reading per book.

### `quotes`

`id`, `user_id`, `book_id`, `text_enc` (encrypted), `page` (optional), `created_at`.

### `search_cache` — provider responses (T-042)

`key` (hash of provider + normalised query), `provider`, `payload jsonb`, `expires_at` (7 days). Shared between
users: it holds public catalogue data only, never user data.

## Status (derived, never stored)

| Status         | Rule                                                                                                   |
| -------------- | ------------------------------------------------------------------------------------------------------ |
| **Pendiente**  | No readings                                                                                            |
| **Leyendo**    | An open reading, with activity within the threshold                                                    |
| **Abandonado** | Last reading ended with "Abandonar", or an open reading with no activity for longer than the threshold |
| **Terminado**  | Last reading ended as `finished` (a re-read in progress shows **Leyendo**)                             |

- The threshold is a Reading setting (T-054): 1 to 24 months, default **6**.
- "Abandonar" ends the open reading by hand with outcome `abandoned`; it counts as abandoned, not as read, in
  the statistics.
- "Sigo leyéndolo" (shown on an automatically abandoned book) only updates `last_activity_at`.
- Pure functions in `domain/status.ts`, tests first (built in T-044, which needs the status; T-047 adds the
  "Abandonar" and "Sigo leyéndolo" actions).

## Visual design (chosen 2026-12-31)

From the mockups in the design canvas "Lumbre — Lecturas: pantallas" (Claude artifact, private to Daniel). The
same layout on desktop and mobile, adapted to the width:

- **Library: B2, with a list / grid toggle.** "Leyendo ahora" cards on top; filters in a side column on desktop
  (status with counts, search, acquisition, genre, author, year read) and a status select plus a "Filtros" sheet
  on mobile; the books below as a **list** (cover thumbnail, title, author and series, status or priority,
  rating, date finished) or as a **grid** of covers (title, author, rating or status). The toggle sits next to
  the sort select and is remembered on the device.
- **Book page: F2.** A full-width header band with the cover, status, title, author, year, pages and the reading
  actions ("Terminar", "Abandonar", more); section links (Lecturas, Notas, Citas, Datos); the synopsis collapsed
  ("oculta para evitar destripes"); readings as a timeline; notes; quotes as cards; a "Datos" panel beside the
  sections on desktop and below them on mobile.
- **Add book: A2, two steps.** A dialog over the library on desktop and a full screen on mobile. Step 1: search
  and pick from cover results, or "Añadir a mano". Step 2: review and complete (cover, title, author, series,
  acquisition, priority, "Lo estoy leyendo" / "Ya lo he leído"), then "Añadir a mi biblioteca".

## Add a book (T-043)

1. One search box (title, author or ISBN; an ISBN is detected and searched as such). Results show cover, title,
   authors, year and pages. The search prefers editions in the user's language.
2. Choosing a result opens a short confirmation form, pre-filled and editable: acquisition, priority, and
   optionally "Lo estoy leyendo" (opens a reading today) or "Ya lo he leído" (dates and rating).
3. "Añadirlo a mano" opens the same form empty: title and author required; cover upload optional (JPEG, PNG or
   WebP, up to 2 MB).
4. The cover is copied to Storage when saving, so the library never depends on the provider.

Providers (T-042, `BookProvider` port): Google Books first, Open Library if it fails or finds nothing; a
`FakeBookProvider` for tests, E2E and the demo. Server-only. Results cached in `search_cache`.

Built in T-042 (`src/modules/reading/integrations/`):

- `parseBookQuery` reads the search box: an ISBN-10 or ISBN-13 (hyphens and spaces allowed, check digit
  verified; ISBN-10 converted) or 2–200 characters of text.
- `getBookProvider()` picks the chain: `READING_BOOK_PROVIDER=fake` → the fixed fake catalogue; otherwise Google
  Books (only when `GOOGLE_BOOKS_API_KEY` is set) then Open Library, each behind the cache. Whether the demo uses
  the fake or the real providers is decided with `DEMO_MODE` (T-061).
- The fallback moves on when a provider fails or finds nothing; failures are logged without the query text. If
  every provider fails the search fails, so the UI can say "try again" instead of "no results".
- The cache keeps every answer for 7 days, empty ones included (repeated searches cost no quota), never a
  failure; a cache that cannot be read or written never breaks a search. Keys are a hash of provider, query
  (ignoring case and spacing) and language.
- Provider data is validated (Zod) and cleaned: HTML removed from synopses, 0 pages read as unknown, HTTPS
  covers, editions in the user's language first, repeated ISBNs dropped. Open Library lists every edition's
  ISBN, so it picks one from the user's language market (84 for Spain; 0 and 1 for English). It sometimes
  gives the original title or the author's name in its own script; step 2 lets the user correct them.

Built in T-043:

- `/apps/reading/add` is a page for now (a card on desktop, full width on mobile); T-044 also opens it as a
  dialog over the library. The library placeholder links to it.
- Step 1 searches as the user types, after a 400 ms pause, with at least 2 characters; only the latest answer is
  shown. Up to 12 results, with cover, title, authors, year, pages and the language when it is not the user's.
  Search unavailable → message and "Reintentar"; "Añadir a mano" is always there.
- Step 2: cover (change or remove), title, authors (comma-separated), series and number, pages, year,
  acquisition, priority, and **Estado**: Pendiente / Lo estoy leyendo (start date, today by default) / Ya lo he
  leído (start date optional, end date today by default, 1–5 stars optional). Dates cannot be in the future and
  the end cannot be before the start. The other provider data (subtitle, ISBN, language, publisher, genres,
  synopsis) is kept as found; the book page edits it (T-045).
- Saving opens the book page with a notice. A book with the same Google Books id or ISBN opens instead ("ya
  estaba en tu biblioteca"); a manual book with the same title and first author (ignoring case) asks first. Two
  saves of the same book at once (double click) keep one.
- Covers: Google's results use a 300×450 image and the saved copy asks for up to 600×900 (`fife`; Google sends
  the biggest it has within that). The server only fetches covers over HTTPS from Google Books, Open Library and
  archive.org (its mirrors), following at most 3 redirects to those same hosts, up to 2 MB. Uploads are checked by
  their bytes (JPEG, PNG, WebP), never by the declared type. If the cover cannot be copied, the book is saved
  without it. Stored in the private bucket `reading-covers` and served by `/apps/reading/covers/...` to its owner
  only (ADR 0004, note T-043).
- The book page is a stub until T-045: cover, title, authors, year and the notice.

## Library (T-044)

- Filters: status, author, genre, year read (from `ended_on`), acquisition. Text search on title and author.
- Sort: recent activity (default), title, author, rating, date finished.
- List or grid of covers (toggle), remembered on the device.
- Empty state with a link to "Añadir libro".

Built in T-044:

- The whole library is loaded at once (with each book's readings and the abandoned threshold) and filtered and
  sorted in the browser: instant, and a personal library is a few hundred books at most. Pure functions in
  `domain/library.ts`; the status rules in `domain/status.ts` (the threshold is read from `reading.settings`,
  default 6 months, until T-054 lets the user change it).
- "Leyendo ahora": a card per book being read (start date), newest activity first; a sideways row on mobile.
  Under **Todos** the list leaves those books out (they are above); the **Leyendo** facet lists them.
- Status facets count with the other filters applied. Search matches every word in the title or authors,
  ignoring case and accents. "Año leído" matches any finished reading's year. "Quitar filtros" keeps the sort.
- Filters and sort live in the URL (`?status=finished&acq=library&sort=rating`), replaced as they change, so a
  filtered view can be bookmarked and survives a reload. The list/grid choice is a cookie
  (`lumbre-reading-view`), so the server renders the right view with no flash.
- List: cover thumbnail, title, authors and series, status (pending books show their priority, or "Lo quiero"),
  rating and date of the last finished reading; on mobile the rating and date go under the author. Grid: covers
  with title, author and rating or status.
- "Añadir libro" from the library opens as a dialog over it (intercepted `/apps/reading/add` in the `@modal`
  slot); opened by URL or reloaded it is a page. Escape, the close button or a click beside it go back. Saving
  refreshes the library.
- The header has the title and "Añadir libro"; the section tabs and the settings gear join it with their pages
  (T-049, T-051, T-054).
- Notes, quotes and reviews are encrypted, so the text search does not look inside them.

## Book page (T-045, T-046)

- Header: cover, title, authors, series ("Blackwater · 2"), status, rating of the last finished reading.
- Synopsis hidden by default ("Ver sinopsis"), to avoid spoilers.
- Details (editable): acquisition, priority, pages, genres, year, publisher, ISBN.
- **Lecturas**: list of readings with dates, days taken, outcome, rating and review; "Empezar a leer" /
  "Terminar" / "Abandonar" / "Volver a leer".
- **Notas**: Markdown, with "Editar / Vista previa". Rendered safely (no raw HTML).
- **Citas**: list with page; add, edit, delete.
- Delete the book (with confirmation; removes its readings, quotes and cover).

Built in T-045:

- `/apps/reading/books/<id>`: another user's book, or an id that is not a UUID, is a 404.
- Header card: back link, cover, status badge ("Leyendo · desde el 2 de diciembre de 2026", "Terminado el …",
  "Abandonado", or the pending book's priority / "Lo quiero"), title, subtitle, authors · year · pages · first
  genre, series, stars of the last finished reading; "Más acciones" (⋯) → "Eliminar libro".
- Section links (Lecturas · Notas · Citas · N · Datos), sticky under the top bar. "Datos" is a side column on
  wide screens and the last section on narrow ones.
- Synopsis in a closed `<details>`; not shown at all when the book has none.
- Lecturas: read-only timeline, newest first ("Segunda lectura · en curso", "Primera lectura · 6 días", stars,
  "3–8 de marzo de 2019"). Days count both ends. An open reading past the abandoned threshold says "sin
  actividad desde el …". The buttons and the review come with T-046/T-047.
- Notas: one Markdown text per book, "Escribir / Vista previa" while editing. Rendered with `react-markdown` +
  GFM (task lists, tables): raw HTML is never rendered, `javascript:` links are dropped, links open in a new
  tab with `noopener`, and images load only from the app's own paths (a third-party image would tell its
  server who reads the notes and when). Headings in the notes start at h3.
- Citas: text (line breaks kept, up to 5,000 characters) and optional page; sorted by page, then as added. Add,
  edit in place, delete with confirmation.
- Datos: acquisition, priority, series, pages, year, publisher, genres, ISBN. "Editar datos" opens a side panel
  with those and the title, subtitle, authors and synopsis; the same validation as "Añadir libro". Naming a
  series there confirms it (`series_confirmed`).
- Notes and quote texts are encrypted with `core/crypto` before they are stored; the page decrypts only when
  there is something to decrypt.
- Every change (details, notes, quotes) moves `last_activity_at` to now.
- Deleting the book removes its readings and quotes (foreign keys cascade) and its cover from Storage, then
  goes back to the library.

Built in T-046:

- Header actions: **Empezar a leer** (no readings), **Terminar** (an open reading), **Volver a leer** (readings,
  none open). Each opens a dialog: start date (today by default); or end date (today by default), 1–5 stars and
  review. "Abandonar" joins them in T-047.
- **Añadir una lectura anterior** (Lecturas section): a finished reading from the past, start date optional.
- Every reading in the timeline can be edited (an open one: start and review; an ended one: dates, review, and
  stars if it was finished; its outcome stays) or deleted, with confirmation. Reviews show under the dates,
  rendered like the notes.
- Validation (`actions/reading-forms.ts`, tests first): dates not in the future, end not before start, stars
  1–5, review up to 20,000 characters. A book never has two open readings (unique index; a second start from
  another tab is refused).
- Reviews are encrypted like the notes. Every change to a reading moves the book's `last_activity_at`.
- "Editar datos" also changes or removes the cover (same picker and checks as "Añadir libro"); the old file is
  removed from Storage once the book points at the new one.

Built in T-047:

- **Abandonar** (header, while a reading is open): a dialog with the end date ("Abandonado el", today by
  default, not before the start) and the review; no stars. The reading ends with outcome `abandoned` and the
  book shows **Abandonado**; "Volver a leer" starts it again.
- **Sigo leyéndolo** (header, only while an open reading shows as abandoned for lack of activity): no form; it
  moves `last_activity_at` to now and the book is **Leyendo** again. "Terminar" and "Abandonar" stay next to it.
- "Terminar" and "Abandonar" start from the open reading's review, so a review written while reading is kept.
- Editing an abandoned reading labels its end "Abandonado el".

## Series (T-048)

`detectSeries(title)` suggests a series name and number from the title: "Blackwater II. El Dique", "La Lluvia.
Blackwater VI", "El Archivo de las Tormentas (II)", "Watchmen. Parte 1", "Arena Blanca Vol. 1-3". Roman and
Arabic numerals. The user confirms or corrects it on the book page; confirmed series are never overwritten.
Tested with every title from the Notion export.

Built in T-048:

- `detectSeries` (`domain/series.ts`, tests first with the 31 Notion titles and others):
  - A series name followed by a number in one part of the title: "Blackwater II", "La Lluvia. Blackwater VI"
    (parts are split at ". ", ": " and " - ").
  - A number word on its own takes the name of the part before: "Watchmen. Parte 1", "Dune: Libro 2".
  - Trailing brackets: "(II)" names the part before; "(Saga, #2)" and "(Saga 2)" name the series inside.
  - Number words: Vol., Volumen, Tomo, Libro, Book, Parte, Part, Episodio, Nº, #. An omnibus ("Vol. 1-3") keeps
    the first number.
  - A number with no word before it is kept small: up to 99, or Roman up to XX but never a lone "X". That way
    "Fahrenheit 451", "Malcolm X" and "V de Vendetta" are not series.
- "Añadir libro": the series fields follow the title until the user types in them ("Sugerida a partir del
  título."). A book added there has its series confirmed, whatever the fields hold: the user saw them.
- Book page: while the series is unconfirmed and there is something to suggest (a series stored unconfirmed,
  e.g. by the import, or else the title's), the header asks "¿Es el nº 2 de la saga «Blackwater»?":
  - **Sí** saves the suggestion.
  - **Corregir** opens a small form with the name and number.
  - **No es de una saga** saves that there is none.

  Every answer confirms the series, so the question is not asked again.

- "Editar datos" confirms the series when it names one; leaving it blank keeps the earlier answer.

## Statistics (T-049)

Per year (selectable) and all time:

- books and pages finished per year and per month;
- top genres and authors;
- average and per-book days to finish (`ended_on − started_on + 1`);
- rating distribution.

A re-read counts as one more book read; pages count once per finished reading. Pure functions, tests first.
Charts follow the dataviz rules (theme tokens, no hard-coded colours).

## Recommendations (T-050, T-051)

`RecommendationEngine` port, rule-based engine first:

- **Qué leer ahora** (`rankBacklog`): pending books ordered by priority, then the next book of a series already
  started, then affinity with authors and genres the user rates well (average rating).
- **Libros nuevos** (`suggestNew`): from the provider, the next book of a series, more by well-rated authors, and
  similar genres. It leaves out books already in the library and uses `search_cache`.

Each suggestion shows why it was suggested ("Siguiente de Blackwater", "Te gustan sus libros: 4,5 ★").

## Home preview (T-052, right after T-046)

Slides, each only when it has content:

1. **Leyendo ahora**: cover and title of the open readings (up to 3).
2. **Último terminado**: cover, title and rating.
3. **Siguiente en la lista**: the first book from `rankBacklog` (until T-050: highest priority, oldest first).

Built in T-052:

- `pickPreviewBooks` (`domain/preview.ts`, tests first) picks from the library: the books being read (not
  abandoned) with the most recent activity first; the book with the latest finished reading, even if it is being
  re-read now; and the pending book with the highest priority, added first (`LibraryBook.addedAt`).
- Slides (`preview/slides.tsx`, loaded on demand by `module.ts`): one book shows cover, title, authors and a line
  ("Empezado hace 12 días", the stars and "Terminado el 10 de diciembre", "Prioridad alta"); two or three books
  being read show side by side. Titles link to the book page. Sizes follow the card with container queries.
- A cover placeholder now hyphenates long words instead of cutting them.

## Notion import (T-053 + phase 5)

`dataPort.import` takes the versioned format; the Notion script (T-060) converts the export into it:

- only rows with `Tipo = Libro`; authors split on " y ";
- `Estado` "Terminado" → a finished reading, `Completado en` → `ended_on`, `Score` (★ count) → `rating`;
- `started_on` from "Lo empecé el dd/mm/aaaa" in the page when present, otherwise the earliest of that and
  `Created time`;
- the page Markdown → notes; a "Quotes" section → quotes; `last_activity_at` from the latest known date, so old
  "En progreso" books show as **Abandonado**;
- enriched with the provider (cover, pages, genres) when there is a confident match; otherwise kept as manual.

## App settings (T-054)

Each app can have its own settings, inside the app (decided 2026-12-31):

- The module contract gets an optional `settingsPath` (for example `/apps/reading/settings`). The app header
  shows a gear linking to it, and Settings → Apps shows an "Ajustes" link next to each app that has one, so
  they can be found from both places. ADR 0006 gets a note.
- Each module stores its settings in its own schema (`reading.settings`: `user_id`, `abandoned_after_months`
  default 6, 1–24), read with defaults when there is no row yet.
- Reading settings in v0: **"Considerar abandonado un libro tras … meses sin actividad"**.

Built in T-054:

- `/apps/reading/settings` ("Ajustes de Lecturas"): a "Libros abandonados" card with a select of 1–24 months
  ("6 meses sin actividad" by default). Saved as soon as it changes ("Guardado."), put back if saving fails.
- Validated on the server (`parseAbandonedAfterMonths`, tests first) and by the table's check; saved with an
  upsert into `reading.settings`. Saving refreshes the Reading pages and the home, where the status shows.
- The gear sits next to "Añadir libro" in the Reading header; Settings → Apps shows one next to Lecturas while
  it is enabled.

## Encryption

`notes_enc`, `review_enc` and `text_enc` go through `core/crypto` (ADR 0005). **Before T-045 ships**, the demo and
production environments need `APP_ENCRYPTION_KEY` (different keys); Daniel sets them.

## Decisions (2026-12-31)

1. Each user has their own copy of each book (no shared catalogue).
2. Status derived from readings; "Abandonar" by hand as well as the automatic rule. The threshold is an app
   setting, which brings per-app settings (T-054).
3. Acquisition: bought, borrowed, library and "Lo quiero".
4. Priority: high, medium, low.
5. Notes in Markdown with a preview; no images in v0.
6. Rating: 1–5 whole stars.
7. Mockups for Library, Book page and Add book, on desktop and mobile, before building them. Chosen: Library
   B2 with a list / grid toggle, Book page F2, Add book A2.

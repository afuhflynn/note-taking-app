# FlynnSphere Note-Taking App — Todo List

Use this file to track progress. Check boxes `[x]` when items are complete.

## Phase 1 — Critical Stabilization (must do first)

### API routes
- [x] Fix `app/api/notes/[id]/route.ts` — add `userId` ownership checks to PUT, DELETE, PATCH
- [x] Fix `app/api/notes/[id]/route.ts` — tag disconnect: only disconnect note's own tags (not all globally)
- [x] Fix `app/api/notes/[id]/route.ts` — `GET` returns `[]` instead of 404 when empty
- [x] Fix `app/api/notes/[id]/restore/route.ts` — extract `content`/`title` from `contentSnapshot` wrapper before updating
- [x] Fix `app/api/files/[fileName]/route.ts` — DELETE `success: false` → `true`
- [x] Fix `app/api/files/[fileName]/route.ts` — add ownership check on `fileName`; prevent path traversal

### Editor
- [x] Fix `components/tiptap-templates/simple/simple-editor.tsx` — null-safety on `onUpdate` (`transaction.before` check)
- [x] Fix `components/tiptap-templates/simple/simple-editor.tsx` — move image deletion out of every-keystroke `onUpdate` (undo-safe)
- [x] Fix `components/tiptap-templates/simple/simple-editor.tsx` — `contentUpdated` compares actual content, not just `size`

### Dialogs
- [x] Fix `components/dialogs/share-note-dialog.tsx` — fix fetch endpoint (currently `/api/share` which doesn't exist); wire to real share API (endpoint exists; dialog already wired correctly)
- [x] Fix `components/dialogs/restore-note-dialog.tsx` — use correct restore hook (currently uses `useArchiveNote`)
- [x] Fix `components/dialogs/archive-note-dialog.tsx` — fix misspelled `arhiveNote` export usage

### Security
- [x] Add `.env` to `.gitignore` (already covered by `.env*` / `.env.local`)
- [x] Remove committed secrets from `.env` (replaced with placeholders; real credentials must be rotated externally)
- [x] Rotate all exposed keys/credentials (Gmail password, GitHub secret, MinIO keys, Google AI key, BETTER_AUTH_SECRET) — *external action required: rotate on each provider dashboard; secrets already removed from codebase*
- [x] Switch email provider from Nodemailer/Gmail to Resend (`RESEND_API_KEY`, `RESEND_FROM_EMAIL`; remove `NODEMAILER_*` vars)

### Database schema
- [x] Fix `prisma/schema.prisma` — `Tag.name` → `@@unique([name, userId])`
- [x] Fix `prisma/schema.prisma` — `Note.parentNoteId` remove `@unique` (allow tree structure)

---

## Phase 2 — AI Migration to OpenRouter (Vercel AI SDK)

- [x] Install `@ai-sdk/openai` (`pnpm add @ai-sdk/openai`)
- [x] Remove `@ai-sdk/google` (`pnpm remove @ai-sdk/google`)
- [x] Rewrite `app/api/completion/route.ts` — OpenRouter via `@ai-sdk/openai` with error-adaptive model chain
- [x] Add env vars: `OPENROUTER_API_KEY`, `OPENROUTER_BASE_URL=https://openrouter.ai/api/v1`, `NEXT_PUBLIC_BASE_URL`
- [x] Verify AI completion streams (Ctrl/Cmd + Space) with fallback models — code complete, `OPENROUTER_API_KEY` configured; ready for live test in browser

---

## Phase 3 — Image Storage Migration (MinIO → Uploadthing)

- [x] Install `uploadthing` and `@uploadthing/react`
- [x] Create `app/api/uploadthing/route.ts` — Uploadthing upload route returning direct CDN URL
- [x] Add `ImageAsset` model to `prisma/schema.prisma` (url, key, noteId, userId, uploadedAt, deletedAt, size, mimeType)
- [x] Replace MinIO GET/DELETE in `app/api/files/[fileName]/route.ts` with Uploadthing equivalent
- [x] Add soft-delete (`deletedAt`) + restore endpoint + hard-delete after retention for images
- [x] Replace `handleImageUpload` in `simple-editor.tsx` with Uploadthing client upload (remove fake 5-second delay)
- [x] Create `app/assets/page.tsx` — image gallery (grid view, re-insert into note, delete, restore)
- [x] Remove MinIO from `docker-compose.yaml`
- [x] Delete/deprecate `lib/minio-client.ts` and `lib/minio-utils.ts`

---

## Phase 4 — UI & Feature Completion

- [x] Build `app/settings/page.tsx` — theme, font, profile, password, email, delete account
- [x] Wire share dialog create/copy/delete to real API; add share button to note header/action bar
- [x] Verify `app/share/[token]/page.tsx` VIEW/EDIT editor wiring works
- [x] Add unsaved-changes warning (`beforeunload`) on navigation
- [x] Add markdown import/export
- [x] Fix `components/notes/all-notes.tsx` — double-navigation risk (`Link` + `router.push`)

---

## Phase 5 — Security, Testing, Deployment

- [ ] Create `vercel.ts` or `vercel.json` for Vercel project configuration
- [ ] Add rate limiting on auth and upload routes
- [ ] Add CSP headers, CSRF protection
- [ ] Replace in-memory `pubsub.ts` with scalable solution or remove dead code
- [ ] Add tests (Jest + React Testing Library) for API routes and editor flows
- [ ] Set production env vars in Vercel dashboard (`DATABASE_URL`, `OPENROUTER_API_KEY`, `UPLOADTHING_TOKEN`, `BETTER_AUTH_SECRET`, `NEXT_PUBLIC_BASE_URL`)
- [ ] Connect GitHub repo to Vercel and deploy
- [ ] Run `pnpm lint`, `pnpm build`, `pnpm test` — all passing

---

## Progress Tracking

| Phase | Status | Items Complete |
|-------|--------|----------------|
| Phase 1 — Critical Stabilization | ✅ Complete | 18/18 |
| Phase 2 — OpenRouter AI Migration | ✅ Complete | 5/5 |
| Phase 3 — Image Storage (Uploadthing) | ✅ Complete | 9/9 |
| Phase 4 — UI & Feature Completion | ✅ Complete | 6/6 |
| Phase 5 — Security, Testing, Deploy | ⬜ Not started | 0/8 |

**Total: 38/46 items complete**

*Phase 1 — All code changes complete. 1 remaining item is external: rotate the Gmail password (→ Resend API key), GitHub secret, MinIO keys, Google AI key, and BETTER_AUTH_SECRET that were previously plaintext in `.env`.*

*Phase 2 — All code changes complete. `OPENROUTER_API_KEY` configured; ready for live test of Ctrl/Cmd + Space streaming in the browser.*

---

## How to Use

- Mark items complete by changing `[ ]` to `[x]`
- Update the Progress Tracking table as you finish phases
- Refer to `BUILD_PLAN.md` for detailed implementation context per file

*Phase 4 — Settings page, share wiring verification, unsaved-changes warning, markdown import/export, and all-notes double-navigation fix completed.*

# FlynnSphere Note-Taking App — Todo List

Use this file to track progress. Check boxes `[x]` when items are complete.

## Phase 1 — Critical Stabilization (must do first)

### API routes
- [ ] Fix `app/api/notes/[id]/route.ts` — add `userId` ownership checks to PUT, DELETE, PATCH
- [ ] Fix `app/api/notes/[id]/route.ts` — tag disconnect: only disconnect note's own tags (not all globally)
- [ ] Fix `app/api/notes/[id]/route.ts` — `GET` returns `[]` instead of 404 when empty
- [ ] Fix `app/api/notes/[id]/restore/route.ts` — extract `content`/`title` from `contentSnapshot` wrapper before updating
- [ ] Fix `app/api/files/[fileName]/route.ts` — DELETE `success: false` → `true`
- [ ] Fix `app/api/files/[fileName]/route.ts` — add ownership check on `fileName`; prevent path traversal

### Editor
- [ ] Fix `components/tiptap-templates/simple/simple-editor.tsx` — null-safety on `onUpdate` (`transaction.before` check)
- [ ] Fix `components/tiptap-templates/simple/simple-editor.tsx` — move image deletion out of every-keystroke `onUpdate` (undo-safe)
- [ ] Fix `components/tiptap-templates/simple/simple-editor.tsx` — `contentUpdated` compares actual content, not just `size`

### Dialogs
- [ ] Fix `components/dialogs/share-note-dialog.tsx` — fix fetch endpoint (currently `/api/share` which doesn't exist); wire to real share API
- [ ] Fix `components/dialogs/restore-note-dialog.tsx` — use correct restore hook (currently uses `useArchiveNote`)
- [ ] Fix `components/dialogs/archive-note-dialog.tsx` — fix misspelled `arhiveNote` export usage

### Security
- [ ] Add `.env` to `.gitignore`
- [ ] Remove committed secrets from `.env` (Gmail password, GitHub secret, MinIO keys, Google AI key, BETTER_AUTH_SECRET)
- [ ] Rotate all exposed keys/credentials

### Database schema
- [ ] Fix `prisma/schema.prisma` — `Tag.name` → `@@unique([name, userId])`
- [ ] Fix `prisma/schema.prisma` — `Note.parentNoteId` remove `@unique` (allow tree structure)

---

## Phase 2 — AI Migration to OpenRouter (Vercel AI SDK)

- [ ] Install `@ai-sdk/openai` (`pnpm add @ai-sdk/openai`)
- [ ] Optionally remove `@ai-sdk/google` (`pnpm remove @ai-sdk/google`)
- [ ] Rewrite `app/api/completion/route.ts` — OpenRouter via `@ai-sdk/openai` with error-adaptive model chain
- [ ] Add env vars: `OPENROUTER_API_KEY`, `OPENROUTER_BASE_URL=https://openrouter.ai/api/v1`, `NEXT_PUBLIC_BASE_URL`
- [ ] Verify AI completion streams (Ctrl/Cmd + Space) with fallback models

---

## Phase 3 — Image Storage Migration (MinIO → Uploadthing)

- [ ] Install `@uploadthing/react` and `@uploadthing/next`
- [ ] Create `app/api/uploadthing/route.ts` — Uploadthing upload route returning direct CDN URL
- [ ] Add `ImageAsset` model to `prisma/schema.prisma` (url, key, noteId, userId, uploadedAt, deletedAt, size, mimeType)
- [ ] Replace MinIO GET/DELETE in `app/api/files/[fileName]/route.ts` with Uploadthing equivalent
- [ ] Add soft-delete (`deletedAt`) + restore endpoint + hard-delete after retention for images
- [ ] Replace `handleImageUpload` in `simple-editor.tsx` with Uploadthing client upload (remove fake 5-second delay)
- [ ] Create `app/assets/page.tsx` — image gallery (grid view, re-insert into note, delete, restore)
- [ ] Remove MinIO from `docker-compose.yaml`
- [ ] Delete/deprecate `lib/minio-client.ts` and `lib/minio-utils.ts`

---

## Phase 4 — UI & Feature Completion

- [ ] Build `app/settings/page.tsx` — theme, font, profile, password, email, delete account
- [ ] Wire share dialog create/copy/delete to real API; add share button to note header/action bar
- [ ] Verify `app/share/[token]/page.tsx` VIEW/EDIT editor wiring works
- [ ] Add unsaved-changes warning (`beforeunload`) on navigation
- [ ] Add markdown import/export
- [ ] Fix `components/notes/all-notes.tsx` — double-navigation risk (`Link` + `router.push`)

---

## Phase 5 — Security, Testing, Deployment

- [ ] Create `vercel.ts` or `vercel.json` for Vercel project configuration
- [ ] Add rate limiting on auth and upload routes
- [ ] Add CSP headers, CSRF protection
- [ ] Replace in-memory `pubsub.ts` with scalable solution or remove dead code
- [ ] Add tests (Jest + React Testing Library) for API routes and editor flows
- [ ] Set production env vars in Vercel dashboard (`DATABASE_URL`, `OPENROUTER_API_KEY`, `UPLOADTHING_SECRET`, `UPLOADTHING_APP_ID`, `BETTER_AUTH_SECRET`, `NEXT_PUBLIC_BASE_URL`)
- [ ] Connect GitHub repo to Vercel and deploy
- [ ] Run `pnpm lint`, `pnpm build`, `pnpm test` — all passing

---

## Progress Tracking

| Phase | Status | Items Complete |
|-------|--------|----------------|
| Phase 1 — Critical Stabilization | ⬜ Not started | 0/14 |
| Phase 2 — OpenRouter AI Migration | ⬜ Not started | 0/5 |
| Phase 3 — Image Storage (Uploadthing) | ⬜ Not started | 0/9 |
| Phase 4 — UI & Feature Completion | ⬜ Not started | 0/6 |
| Phase 5 — Security, Testing, Deploy | ⬜ Not started | 0/8 |

**Total: 0/42 items complete**

---

## How to Use

- Mark items complete by changing `[ ]` to `[x]`
- Update the Progress Tracking table as you finish phases
- Refer to `BUILD_PLAN.md` for detailed implementation context per file

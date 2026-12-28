# FlynnSphere Note-Taking App — Build & Publish Plan

> Comprehensive plan to stabilize, improve, and publish the note-taking application. Covers editor bugs, data integrity, image storage migration (MinIO → Uploadthing), AI provider migration (Gemini → OpenRouter via Vercel AI SDK), UI completion, security, testing, and deployment.

---

## 1. What We're Building

A full-stack rich-text note-taking application deployed on Vercel.

**Users should be able to:**
- Create, read, update, delete notes with a rich-text (Tiptap) editor
- Tag, search, archive, and restore notes
- Share notes with view/edit permissions and expiration
- View version history and restore previous versions
- Upload, manage, delete, and restore images inside notes (via Uploadthing)
- Use AI inline completion (via OpenRouter free models)
- Work offline with auto-save and sync on reconnect
- Navigate entirely by keyboard
- Select color and font themes
- Use the app on mobile and desktop

---

## 2. Current State & Problem Inventory

### A. Image Storage — Critical (MinIO must be replaced)

| # | Problem | Impact |
|---|---------|--------|
| 1 | Self-hosted MinIO required via `docker-compose` | App will not run on Vercel/serverless without a persistent VM |
| 2 | No image metadata in DB | Cannot list, audit, or garbage-collect orphaned images |
| 3 | Filename collisions (`users/${userId}/images/${fileName}`) | Re-uploading same filename silently overwrites previous |
| 4 | DELETE returns `success: false` on success | UI cannot trust the response |
| 5 | Images proxied through Next.js API | Slow, wastes bandwidth, no CDN caching |
| 6 | No delete/restore workflow | Images hard-delete immediately, no undo/trash |
| 7 | Fake 5-second upload delay | Misleading UX after upload already completed |
| 8 | No image resize/compression | 5MB raw uploads, slow editor rendering |

### B. Editor Rendering & Content Bugs

| # | Problem | Impact |
|---|---------|--------|
| 9 | `immediatelyRender: false` with no mount handling | Editor may appear blank on load |
| 10 | `content: content \|\| ""` inconsistent with Tiptap JSON | Double-wrapping can break Tiptap document format |
| 11 | `onUpdate` accesses `transaction.before` without null check | Crashes on initial mount / null transactions |
| 12 | Image deletion runs inside `onUpdate` on every keystroke | Deleted images permanently removed even if user undoes |
| 13 | `contentUpdated` compares doc `size` only | Same-length edits not marked as unsaved |
| 14 | No unsaved-changes warning | Navigating away loses edits silently |
| 15 | Image button conditional on `newNote \|\| currentNote` | Inconsistent image insertion availability |

### C. API Route Bugs (Data Integrity & Security)

| # | Problem | Impact |
|---|---------|--------|
| 16 | `GET /api/notes` returns 404 when empty | UI expects array; breaks notes list entirely |
| 17 | `PUT` disconnects **all tags globally** (no `where`) | Note disconnected from every tag in DB |
| 18 | `PUT` / `DELETE` / `PATCH` no ownership check | Any user can edit/delete any note |
| 19 | Slug globally unique (`@unique`) | Two users cannot share a note title |
| 20 | `POST /api/share/[token]` compares ID to email | Collaborator logic always fails |
| 21 | Share dialog fetches `/api/share` (does not exist) | 404 — share UI non-functional |
| 22 | `GET /api/notes/[id]` filters `archived: false` | Archived notes cannot be fetched by ID |

### D. Database / Schema Issues

| # | Problem | Impact |
|---|---------|--------|
| 23 | `Tag.name` is `@unique` globally | Two users cannot both have tag "Work" |
| 24 | `Note.parentNoteId` is `@unique` | Enforces 1:1 instead of tree structure |
| 25 | Full-text search SQL references `_NoteToTag` | May not match actual Prisma join table naming |
| 26 | Restore route passes `contentSnapshot` wrapper object | Stores `{content, title}` instead of raw content |
| 27 | `Note.size` field unreliable | Used as "changed" signal but not updated on every edit |

### E. UI / Feature Gaps

| # | Problem | Impact |
|---|---------|--------|
| 28 | `app/settings/page.tsx` is empty | Dead end for users |
| 29 | No asset/image gallery | Users cannot view or manage uploaded images |
| 30 | `RestoreNoteDialog` uses `useArchiveNote` (misspelled `arhiveNote`) | Wrong hook, broken restore logic |
| 31 | `AllNotes` uses `Link` + programmatic `router.push` | Double-navigation risk |
| 32 | `useQueryStates` with `shallow: false` on every keystroke | Aggressive URL updates |
| 33 | No markdown import/export | Listed as incomplete in `tasks.md` |
| 34 | Share UI not wired to real API | Share API exists but dialog targets non-existent routes |

### F. Auth, Security & Deployment

| # | Problem | Impact |
|---|---------|--------|
| 35 | **Committed secrets in `.env`** | Gmail password, GitHub secret, MinIO keys, Google AI key checked into git — **critical** (Gmail password to be replaced by Resend API key) |
| 36 | `.env` points to `localhost` | Won't work in production |
| 37 | No rate limiting | All API routes open to abuse |
| 38 | Image routes lack ownership verification | Path-traversal risk on `fileName` |
| 39 | `pubsub.ts` is in-memory only | Not scalable across serverless functions |
| 40 | Socket.io server (port 3001) never started | Real-time collaboration code exists but unwired |
| 41 | No `vercel.ts` / `vercel.json` | No production build configuration |
| 42 | No tests | Jest configured but zero test files |

---

## 3. Architecture Decisions

### 3.1 Image Storage: Uploadthing (Recommended over Vercel Blob)

**Decision: Use Uploadthing.**

| Factor | Uploadthing | Vercel Blob |
|--------|-------------|-------------|
| Image transformations (resize/crop/format via URL) | ✅ Built-in | ❌ None |
| React upload components (`<UploadButton>`) | ✅ Drop-in | ❌ Build from scratch |
| File metadata & listing API | ✅ Built-in | ❌ Custom tracking needed |
| Delete + restore workflow | ✅ Native delete + custom soft-delete | ❌ Native delete only |
| Tiptap editor integration | ✅ Purpose-built | ❌ Manual wiring |
| Vercel serverless compatible | ✅ Client signed URLs | ✅ First-party |

**Rationale:** Images are core content in this notes app. Uploadthing gives image transformations (serve `?height=800` instead of 5MB originals), a real file listing API for an image gallery, and clean React components for the editor upload flow. Vercel Blob is simpler but lacks transforms and requires custom metadata/gallery logic.

### 3.2 AI Provider: OpenRouter via Vercel AI SDK

**Decision: Replace Google Gemini with OpenRouter using `@ai-sdk/openai`.**

OpenRouter exposes an OpenAI-compatible endpoint (`https://openrouter.ai/api/v1`). One API key gives access to 100+ models. We will use an **error-adaptive model chain** with free-tier models:

1. `meta-llama/llama-3.2-3b-instruct:free` (primary — fast inline completion)
2. `google/gemma-2-9b-it:free` (fallback)
3. `microsoft/phi-3-mini-128k-instruct:free` (fallback)

Behavior: retry with backoff on 429/5xx, fail fast on 401/403, graceful 502 if all models fail.

---

## 4. Phased Execution Plan

### Phase 1 — Critical Stabilization (Do First)

Fix bugs that break the editor, data integrity, and security before adding anything new.

**Files to change:**

| File | Change |
|------|--------|
| `app/api/notes/[id]/route.ts` | Add `userId` ownership checks to PUT, DELETE, PATCH. Fix tag disconnect (only disconnect the note's own tags, not all tags globally). Fix `GET` to return `[]` instead of 404 when empty. |
| `app/api/notes/[id]/restore/route.ts` | Fix type mismatch: extract `content` and `title` from `contentSnapshot` wrapper before updating note. |
| `app/api/files/[fileName]/route.ts` | Fix DELETE `success: false` → `true`. Add ownership check. Validate `fileName` to prevent path traversal. |
| `app/api/upload/route.ts` | (Phase 1 prep) Deprecate MinIO upload route; will be replaced in Phase 3. |
| `components/tiptap-templates/simple/simple-editor.tsx` | Add null-safety to `onUpdate` (`transaction.before` check). Move image deletion out of every-keystroke `onUpdate` into explicit user action. Fix `contentUpdated` to compare actual content, not just `size`. |
| `components/dialogs/share-note-dialog.tsx` | Fix fetch endpoint (currently `/api/share` which does not exist). Wire to real share API. |
| `components/dialogs/restore-note-dialog.tsx` | Fix to use correct restore hook/logic (currently uses `useArchiveNote`). |
| `.env` | Remove all committed secrets. Add `OPENROUTER_API_KEY`, `OPENROUTER_BASE_URL`, `UPLOADTHING_*` vars. Replace `NODEMAILER_*` with `RESEND_API_KEY`, `RESEND_FROM_EMAIL`. |
| `.gitignore` | Ensure `.env`, `.env.local`, `.env.production`, `.env.development` are ignored. |
| `prisma/schema.prisma` | Fix `Tag.name` → `@@unique([name, userId])`. Fix `Note.parentNoteId` (remove `@unique` for tree structure). |

**Acceptance criteria:**
- Editor does not crash on mount or during edits
- Notes cannot be edited/deleted by other users
- Empty notes list returns `[]` not 404
- Image delete response is trustworthy
- Secrets removed from git history (or at least `.gitignore`d going forward)
- Email provider switched from Nodemailer/Gmail to Resend (`RESEND_API_KEY`, `RESEND_FROM_EMAIL`; `NODEMAILER_*` removed)

---

### Phase 2 — AI Migration to OpenRouter (Vercel AI SDK)

Replace direct Google Gemini with OpenRouter through `@ai-sdk/openai`.

**Files to change:**

| File | Change |
|------|--------|
| `package.json` | Add `@ai-sdk/openai`. Optionally remove `@ai-sdk/google`. |
| `app/api/completion/route.ts` | Rewrite to use `openai({ baseURL: process.env.OPENROUTER_BASE_URL, apiKey: process.env.OPENROUTER_API_KEY })` with error-adaptive model chain. Add OpenRouter headers (`HTTP-Referer`, `X-Title`). |
| `.env` | Add `OPENROUTER_API_KEY=sk-or-...`, `OPENROUTER_BASE_URL=https://openrouter.ai/api/v1`, `NEXT_PUBLIC_BASE_URL`. |
| `hooks/use-ai-completion.ts` | No changes needed (already calls `/api/completion`). |
| `SimpleEditor` | No changes needed (Ctrl/Cmd + Space still works). |

**Acceptance criteria:**
- AI completion streams successfully via OpenRouter
- If primary model fails, fallback model is tried
- User sees graceful error if all models unavailable
- No dependency on Google Gemini API key

---

### Phase 3 — Image Storage Migration (MinIO → Uploadthing)

Replace self-hosted MinIO with Uploadthing.

**Files to change:**

| File | Change |
|------|--------|
| `package.json` | Add `uploadthing` (server SDK, imports from `uploadthing/next`) and `@uploadthing/react` (client components). Remove `@aws-sdk/client-s3` (after migration). |
| `app/api/uploadthing/route.ts` | Create Uploadthing upload route returning direct CDN URL. |
| `app/api/files/[fileName]/route.ts` | Replace MinIO GET/DELETE with Uploadthing equivalent. Add soft-delete (`deletedAt`) + restore endpoint + hard-delete after retention. |
| `prisma/schema.prisma` | Add `ImageAsset` model: `id`, `url`, `key`, `noteId`, `userId`, `uploadedAt`, `deletedAt`, `size`, `mimeType`. |
| `components/tiptap-templates/simple/simple-editor.tsx` | Replace `handleImageUpload` with Uploadthing client upload. Remove fake 5-second delay. Use real progress. |
| `app/assets/page.tsx` | Create image gallery (grid view, re-insert into note, delete, restore). |
| `docker-compose.yaml` | Remove MinIO service (after migration complete). |
| `lib/minio-client.ts`, `lib/minio-utils.ts` | Delete or deprecate. |

**Acceptance criteria:**
- Images upload to Uploadthing CDN with unique keys (no collisions)
- Image metadata stored in `ImageAsset` table
- Delete + restore workflow works (soft-delete, restore, hard-delete)
- Image gallery accessible at `/assets`
- No Docker/MinIO required to run the app
- Images served via CDN with transformations (`?height=800`)

---

### Phase 4 — UI & Feature Completion

Finish unfinished features.

**Files to change:**

| File | Change |
|------|--------|
| `app/settings/page.tsx` | Build real settings: theme, font, profile, password, email, delete account. |
| `components/dialogs/share-note-dialog.tsx` | Wire create/copy/delete share links to real API. Add share button to note header/action bar. |
| `app/share/[token]/page.tsx` | Ensure VIEW/EDIT editor wiring works correctly. |
| `app/notes/page.tsx` or components | Add unsaved-changes warning (`beforeunload`). |
| `app/notes/page.tsx` or components | Add markdown import/export. |
| `components/notes/all-notes.tsx` | Fix double-navigation risk (`Link` + `router.push`). |

**Acceptance criteria:**
- Settings page is functional
- Image gallery works end-to-end
- Share flow complete (create, copy, delete, view shared note)
- No data loss on navigation (unsaved warning)
- Markdown import/export available

---

### Phase 5 — Security, Testing, Deployment

Make it production-ready.

**Files to change:**

| File | Change |
|------|--------|
| `vercel.ts` or `vercel.json` | Create Vercel project configuration. |
| API routes | Add rate limiting on auth and upload routes. |
| `next.config.ts` or middleware | Add CSP headers, CSRF protection. |
| `lib/pubsub.ts` | Replace in-memory pubsub with scalable solution or remove dead code. |
| `__tests__/` or `*.test.ts` | Add Jest + React Testing Library tests for API routes and editor flows. |
| `.env` (Vercel dashboard) | Set production env vars: `DATABASE_URL`, `OPENROUTER_API_KEY`, `UPLOADTHING_TOKEN`, `BETTER_AUTH_SECRET`, `NEXT_PUBLIC_BASE_URL`. |
| GitHub → Vercel | Connect repo, deploy, configure custom domain if desired. |

**Acceptance criteria:**
- App deployed on Vercel
- Environment variables configured (none in code)
- Rate limiting active on sensitive routes
- Tests passing
- Lint and typecheck clean

---

## 5. File-by-File Change Map

| File | Phase(s) | Change Summary |
|------|----------|----------------|
| `app/api/completion/route.ts` | 2 | OpenRouter via `@ai-sdk/openai`, error-adaptive chain |
| `app/api/notes/[id]/route.ts` | 1 | Ownership checks, tag disconnect fix, empty array fix |
| `app/api/notes/[id]/restore/route.ts` | 1 | Fix content snapshot type mismatch |
| `app/api/files/[fileName]/route.ts` | 1, 3 | Fix success flag, ownership, path traversal; then Uploadthing |
| `app/api/uploadthing/route.ts` | 3 | New Uploadthing upload route |
| `app/settings/page.tsx` | 4 | Build real settings UI |
| `app/assets/page.tsx` | 3, 4 | Image gallery |
| `components/tiptap-templates/simple/simple-editor.tsx` | 1, 3 | `onUpdate` null-safety, image deletion logic, Uploadthing upload |
| `components/dialogs/share-note-dialog.tsx` | 1, 4 | Fix endpoint, wire real share API |
| `components/dialogs/restore-note-dialog.tsx` | 1 | Fix wrong hook |
| `components/dialogs/archive-note-dialog.tsx` | 1 | Fix misspelled `arhiveNote` export |
| `.env` | 1 | Remove secrets, add OpenRouter + Uploadthing vars |
| `.gitignore` | 1 | Ignore `.env*` |
| `prisma/schema.prisma` | 1, 3 | Add `ImageAsset` model, fix `Tag.name` unique, fix `parentNoteId` |
| `docker-compose.yaml` | 3 | Remove MinIO |
| `lib/minio-client.ts`, `lib/minio-utils.ts` | 3 | Delete or deprecate |
| `vercel.ts` / `vercel.json` | 5 | Vercel project config |
| `package.json` | 2, 3 | Add `@ai-sdk/openai`, `@uploadthing/*` |

---

## 6. Recommended Execution Order

1. **Phase 1 — Critical Stabilization** (1–2 days)  
   Unblocks everything. Editor and data layer must be correct before storage/AI changes.

2. **Phase 2 — OpenRouter AI** (0.5 day)  
   Swap AI provider while editor is stable.

3. **Phase 3 — Uploadthing Migration** (1–2 days)  
   Biggest infrastructure change. Test uploads/delete against working editor.

4. **Phase 4 — UI Completion** (2–3 days)  
   Settings, gallery, share wiring, unsaved warning, markdown import/export.

5. **Phase 5 — Security, Tests, Deploy** (1–2 days)  
   Vercel deployment, env vars, rate limiting, tests.

**Total estimated: 6–10 days.**

---

## 7. OpenRouter Implementation Reference

### Environment variables (never commit)
```env
OPENROUTER_API_KEY=sk-or-...
OPENROUTER_BASE_URL=https://openrouter.ai/api/v1
NEXT_PUBLIC_BASE_URL=https://your-app.vercel.app
```

### Route structure (`app/api/completion/route.ts`)
```ts
import { openai } from "@ai-sdk/openai";
import { streamText } from "ai";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export const maxDuration = 30;

const MODEL_CHAIN = [
  "meta-llama/llama-3.2-3b-instruct:free",
  "google/gemma-2-9b-it:free",
  "microsoft/phi-3-mini-128k-instruct:free",
] as const;

const openrouter = openai({
  baseURL: process.env.OPENROUTER_BASE_URL!,
  apiKey: process.env.OPENROUTER_API_KEY!,
});

export async function POST(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return new Response("Unauthorized", { status: 401 });

  const { prompt, context } = await req.json();
  let lastError: unknown;

  for (const modelId of MODEL_CHAIN) {
    try {
      const model = openrouter.chat(modelId, {
        headers: {
          "HTTP-Referer": process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000",
          "X-Title": "FlynnSphere Notes",
        },
      });

      const result = await streamText({
        model,
        system: `You are a helpful AI writing assistant embedded in a note-taking app. ...`,
        prompt: `Context: ${context}\n\nUser wrote: ${prompt}\n\nContinue writing:`,
        temperature: 0.7,
      });

      return result.toTextStreamResponse();
    } catch (error: any) {
      lastError = error;
      if (error?.status === 401 || error?.status === 403) break;
      console.warn(`[OpenRouter] model "${modelId}" failed:`, error?.message);
    }
  }

  return new Response(
    JSON.stringify({ error: "AI completion temporarily unavailable", details: String(lastError) }),
    { status: 502, headers: { "Content-Type": "application/json" } },
  );
}
```

---

## 8. Uploadthing Implementation Reference

### Environment variables
```env
# Get your token from https://uploadthing.com/ (dashboard -> API Keys)
UPLOADTHING_TOKEN=...
```

### New Prisma model
```prisma
model ImageAsset {
  id        String   @id @default(cuid())
  url       String
  key       String   @unique
  noteId    String?
  userId    String
  mimeType  String
  size      Int
  uploadedAt DateTime @default(now())
  deletedAt DateTime?

  user   User    @relation(fields: [userId], references: [id], onDelete: Cascade)
  note   Note?   @relation(fields: [noteId], references: [id], onDelete: SetNull)

  @@index([userId])
  @@index([noteId])
}
```

---

## 9. Definition of Done (Per Phase)

### Phase 1 Done When:
- [ ] Editor loads without blank screen on mount
- [ ] PUT/DELETE/PATCH on notes require `userId` match
- [ ] Tag disconnect only affects the note's own tags
- [ ] `GET /api/notes` returns `[]` when empty (not 404)
- [ ] Image DELETE returns `success: true`
- [ ] Share dialog uses existing API endpoints
- [ ] Restore dialog uses correct restore logic
- [ ] `.env` secrets removed and `.gitignore`d

### Phase 2 Done When:
- [ ] AI completion streams via OpenRouter
- [ ] Fallback chain works (primary → secondary → tertiary)
- [ ] Graceful error shown when all models fail
- [ ] No `@ai-sdk/google` dependency (optional cleanup)

### Phase 3 Done When:
- [ ] Images upload to Uploadthing with unique keys
- [ ] `ImageAsset` table populated on upload
- [ ] Delete soft-deletes (`deletedAt`), restore works, hard-delete after retention
- [ ] Image gallery at `/assets` lists user images
- [ ] Editor uses Uploadthing upload with real progress
- [ ] MinIO/Docker no longer required

### Phase 4 Done When:
- [ ] Settings page functional (theme, font, profile, password, email)
- [ ] Share flow complete (create, copy, delete, view shared note)
- [ ] Unsaved-changes warning on navigation
- [ ] Markdown import/export
- [ ] No double-navigation in notes list

### Phase 5 Done When:
- [ ] `vercel.ts` / `vercel.json` configured
- [ ] Rate limiting on auth and upload routes
- [ ] CSP headers configured
- [ ] Tests passing (Jest + RTL)
- [ ] App deployed on Vercel
- [ ] Production env vars set in Vercel dashboard

---

## 10. Risks & Mitigation

| Risk | Mitigation |
|------|------------|
| Uploadthing rate limits on free tier | Implement retry/backoff; cache image URLs in CDN |
| OpenRouter model deprecation | Model chain has 3 fallbacks; easy to swap model strings |
| Data loss during image migration | Keep MinIO running during transition; migrate in batches with verification |
| Schema migration breaks existing data | Test migrations locally with `prisma migrate dev` before production |
| Committed secrets already in git history | Rotate all exposed keys (Gmail password → Resend API key, GitHub, Google AI, MinIO, BETTER_AUTH_SECRET) |

---

## 11. Immediate Next Step

**Start Phase 1.** The first code change should be:

1. Add `.env` to `.gitignore` and remove committed secrets
2. Fix `app/api/notes/[id]/route.ts` ownership checks and tag disconnect
3. Fix editor `onUpdate` null-safety in `simple-editor.tsx`
4. Fix image delete `success: false` in `app/api/files/[fileName]/route.ts`

Once Phase 1 is complete, proceed to Phase 2 (OpenRouter) and Phase 3 (Uploadthing) in order.

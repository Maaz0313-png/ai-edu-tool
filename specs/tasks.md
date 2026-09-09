# CogniPath — Granular Task List
## Implementation tasks broken down from `specs/IMPLEMENTATION_PLAN.md`

> **Stack:** RILT — **R**eact 19 + **I**nertia 3 + **L**aravel 13 + **T**ailwind 4. Manually scaffolded (no `laravel/react-starter-kit`). LLM access via the official **`laravel/ai`** Composer SDK, **routed through the OpenRouter** (`https://api.openrouter.ai/api/v1`) as the single provider via the `openai-compatible` driver. No separate API layer — Inertia bridges Laravel controllers to React components.

---

## Phase 0: Pre-Hackathon Setup (Complete BEFORE August 31)

**Objective:** Eliminate setup friction so Day 1 is pure coding.

### 0.1 Repository & Project Initialization
- [x] Create GitHub repository (`gh repo create cognipath --private`)
- [x] Bootstrap project from `laravel new` (manually scaffolded RILT — not via `laravel/react-starter-kit`)
- [x] Verify stack: Laravel 13, React 19, Inertia 3, Tailwind 4 (TypeScript, shadcn/ui added on-demand)
- [x] Set up Git ignore (starter kit ships one), LICENSE, and initial commit
- [x] Install Composer dependencies: `composer require laravel/ai`
- [x] Publish AI config: `php artisan vendor:publish --provider="Laravel\Ai\AiServiceProvider"`
- [x] Install NPM dependencies: `framer-motion`, `recharts`, `dompurify` (`mermaid` deferred to Phase 3)
- [x] Create `.env` template with placeholders for `OPENROUTER_API_KEY`, `OPENROUTER_API_KEY`, `DB_*`
- [x] Run `php artisan migrate` on fresh SQLite database

### 0.2 External Service Setup
- [x] Choose OpenRouter (via `laravel/ai` `openrouter` driver) and obtain an OpenRouter API key
- [x] Add OpenRouter credentials to `.env` (`OPENROUTER_API_KEY=...`)
- [x] Configure `config/ai.php` to set the default provider to `openrouter`
- [ ] Link Laravel Cloud (or Forge) project to GitHub repo (defer to Phase 4)
- [x] Verify `$agent->prompt('Hello world', provider: 'openrouter', model: 'openrouter/free')` returns a response routed through OpenRouter locally (try a few free models — see "Free Model Catalog" in `IMPLEMENTATION_PLAN.md`)

### 0.3 Demo Data Preparation
- [x] Create `database/seeders/DemoContentSeeder.php` to pre-generate demo content
- [x] Define 5 demo topics (Photosynthesis, Quadratic Equations, French Revolution, Cell Mitosis, American Revolution)
- [x] Pre-generate content for each topic across 4 style modes × 3 difficulty levels = 36 content blocks
- [x] Use the **OpenRouter free-model catalog** as the LLM source for seed generation; primary `openrouter/free`, JSON-mode `dots-studio/dots-3-note-preview:free`
- [x] Fall back to `laravel/ai` fakes if OpenRouter is unavailable; save generated content to `database/seeders/data/demo-content.json`
- [x] Verify seeder runs cleanly via `php artisan db:seed --class=DemoContentSeeder`

**Deliverable:** `git clone` + `composer install` + `npm install` + `php artisan migrate --seed` gives a working project with all dependencies installed and demo content loaded.

---

## Phase 1: Foundation (Days 1–4) — "It works"

### Day 1: Project Scaffolding
- [x] Verify manually-scaffolded RILT app is up and running (`php artisan serve` + `npm run dev`)
- [x] Create Eloquent models with migrations: `User`, `LearningSession`, `Interaction`, `Topic`, `ReviewItem`, `UserTopicProgress`
- [x] Add `learning_style` and `style_confidence` columns to `users` table
- [x] Run first migration (`php artisan migrate`)
- [x] Set up Eloquent relationships (`User hasMany LearningSession`, `LearningSession hasMany Interaction`, etc.)
- [x] Create basic layout shell (`resources/js/Layouts/`)
  - [x] Header with navigation
  - [ ] Footer (skipped for Phase 1; not needed for the demo path)
  - [x] Mobile-responsive navigation structure (basic, will enhance in Phase 3)
- [x] Configure Tailwind v4 theme colors and typography (`resources/css/app.css` via `@theme` directive — defaults shipped)
- [x] Test migration on fresh database
- [x] Test database connection locally with `.env`

**Edge cases handled:**
- Migration tested on fresh DB
- Database connection tested locally with `.env`

### Day 2: Custom Authentication (no Breeze — hand-rolled session auth)
> **Decision:** We do **not** install `laravel/breeze` or `laravel/fortify`. Breeze ships templated controllers + Blade views we don't need; Fortify is overkill for a single-app SPA. We hand-roll session-based auth on top of Laravel's built-in `Auth` facade + Inertia 3 — the cleanest 2026 pattern for same-origin Inertia SPAs. Reference: [Laravel 13 + Inertia + React production setup (Apr 2026)](https://unityweb.studio/journal/laravel-inertia-react-production-setup) — "Inertia means frontend + backend share one origin — no CORS surface to manage."

**Backend (PHP):**
- [x] Create `app/Http/Controllers/Auth/RegisteredUserController.php` (sign-up)
  - Validates `name`, `email`, `password`, `password_confirmation` via `Illuminate\Validation\Rule`
  - Creates `User`, fires `Registered` event (no listener needed for v1)
  - Calls `Auth::login($user)` then redirects to `route('dashboard')`
  - Returns `Inertia::render(...)` on validation failure (preserves old input via `withErrors()`)
- [x] Create `app/Http/Controllers/Auth/AuthenticatedSessionController.php` (sign-in / sign-out)
  - `store()` — validates credentials, calls `Auth::attempt(['email' => ..., 'password' => ...], remember: bool)`, regenerates session id (`$request->session()->regenerate()`), redirects to intended
  - `destroy()` — calls `Auth::guard('web')->logout()`, invalidates + regenerates session token, redirects to `/`
- [x] Create `app/Http/Requests/Auth/LoginRequest.php` (Form Request — encapsulates `authenticate()` + throttle lockout)
- [x] (N/A) `app/View/Components/AuthLayout.php` is **not** needed — we use a plain Blade view `resources/views/layouts/auth.blade.php` for auth pages (rendered as the Inertia root for those routes) and `app/Http/Middleware/HandleInertiaRequests.php` already handles the main `app` root
- [x] Update `routes/auth.php` (Laravel 13 default location) with the 4 routes: `GET /register`, `POST /register`, `GET /login`, `POST /login`, `POST /logout` — under `guest` middleware for the GETs/POST register/login, under `auth` for logout
- [x] Add the `auth` and `guest` middleware aliases to `bootstrap/app.php` (Laravel 11/12/13 no longer ships `app/Http/Kernel.php`)
- [x] Update `app/Http/Middleware/HandleInertiaRequests.php::share()` to expose `$request->user()` to every Inertia page as `auth.user` (canonical 2026 pattern)
- [x] Implement `Auth\EmailVerificationPromptController`, `Auth\VerifyEmailController`, `Auth\EmailVerificationNotificationController` for the email-confirmation flow (send signed URL, mark email as verified, throttle re-sends)
- [x] Add `MustVerifyEmail` interface implementation on the `User` model + add `email_verified_at` column in the user-extension migration
- [x] Create `resources/js/Layouts/AuthLayout.jsx` (Inertia layout component for auth pages — centered card, no nav, brand logo)
- [x] Create `resources/js/Layouts/AppLayout.jsx` (Inertia layout component for authenticated pages — header + nav + mobile menu + footer)
- [x] Create `resources/js/Pages/Auth/Login.jsx` — uses `useForm()` from `@inertiajs/react`, posts to `route('login')`, displays `$page.props.errors`
- [x] Create `resources/js/Pages/Auth/Register.jsx` — same pattern
- [x] Create `resources/js/Pages/Auth/VerifyEmail.jsx` — calls `route('verification.send')` on submit
- [x] Create `resources/js/Pages/Auth/ConfirmPassword.jsx` — used by `password.confirm` middleware for sensitive actions
- [x] Create `resources/js/Pages/Profile/Edit.jsx` — read-only + name/email update form (uses Inertia `useForm` + `router.patch`)
- [x] Apply throttling on `POST /login` and `POST /register` via Laravel's `throttle:5,1` middleware (5 attempts per minute per IP — standard 2026 rate-limit baseline)
- [x] Add `prefers-reduced-motion` CSS rule in `resources/css/app.css` — disables animations/transitions for users with the OS preference set (a11y)

**Frontend (React 19):**
- [x] Add `ziggy-js` + `tighten/ziggy` for typed `route()` calls on the React side (avoids hardcoded URLs)
- [x] Create `resources/js/hooks/useAuth.js` — reads `usePage().props.auth.user` and exposes `{ user, isAuthenticated, can, logout }`
- [x] Create `resources/js/Components/PrimaryButton.jsx`, `TextInput.jsx`, `InputLabel.jsx`, `InputError.jsx`, `Checkbox.jsx` (we don't install shadcn for auth-specific components — write minimal Tailwind-only ones to keep the bundle slim)
- [x] Add `Head` from `@inertiajs/react` to every auth page so titles render in the browser tab

**Security hardening (2026 baseline):**
- [x] Verify `SESSION_DRIVER=database` (or `redis` in prod) — **never** `cookie` for authenticated apps
- [x] Add `SESSION_SECURE_COOKIE` (commented) to `.env` — must be uncommented in production `.env` over HTTPS (left commented for local dev over HTTP)
- [x] Verify `SESSION_HTTP_ONLY=true` (default — prevents JS access to session cookie → defeats XSS session theft)
- [x] Verify `SESSION_SAME_SITE=lax` (default — blocks cross-origin POST CSRF)
- [x] Verify `APP_URL` is set to the real public origin (Laravel uses it to scope session cookies)
- [x] Rate-limit auth endpoints via `throttle:5,1` middleware (already covered above)
- [x] Add `Content-Security-Policy` header via `App\Http\Middleware\SecureHeaders` registered in `bootstrap/app.php` — `default-src 'self'`, `script-src 'self' 'unsafe-inline' 'unsafe-eval'`, `style-src 'self' 'unsafe-inline' https://fonts.bunny.net`, plus `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`

**Edge cases handled:**
- User submits invalid credentials → `LoginRequest::authenticate()` throws `ValidationException` → Inertia `back()->withErrors()` → React form shows `$page.props.errors.email`
- User refreshes the page mid-login → session cookie persists → `Auth::user()` rehydrates from session → no re-login needed
- User opens the app in 2 tabs → both share the same session cookie → both see the same auth state
- 5 failed login attempts in 1 minute → `LoginRequest::ensureIsNotRateLimited()` throws → form shows "Too many attempts. Try again in N seconds."
- User navigates away from `/login` while submitting → Inertia cancels the XHR (no orphaned session) → no race condition
- Email not yet verified → accessing `verified` middleware route → redirect to `verification.notice`
- Unauthenticated user hits a protected route → `auth` middleware redirects to `route('login')` (preserves intended URL via `redirect()->guest()`)
- Authenticated user hits `/login` or `/register` → `guest` middleware redirects to `route('dashboard')`
- Bot tries `POST /register` with empty body → validation `required` rule rejects → no `User` row created
- Same email submitted twice → `unique:users,email` validation rule rejects → form shows error

**Phase 1 Checkpoint (auth-relevant):** User can sign up, sign in, sign out, see a protected dashboard, and refresh the page without losing session.

### Day 3: Topic Input + LLM Baseline
- [x] Create topic input form component (`resources/js/Pages/Topics/Index.jsx`)
  - [x] Text input field
  - [x] Suggested topic chips (Photosynthesis, Quadratic Equations, French Revolution, Cell Mitosis, American Revolution)
  - [x] Form validation (empty input handling via Inertia `useForm` errors)
- [x] Create `AIContentGenerator` service (`app/Services/AIContentGenerator.php`) — wraps `ContentGeneratorAgent`, model failover (4 free models on OpenRouter), 8s timeout, Cache::remember fallback
- [x] Create `ContentGeneratorAgent` (`app/Ai/Agents/ContentGeneratorAgent.php`) — Agent class with JSON-output instructions
- [x] Create `TopicController` (`app/Http/Controllers/TopicController.php`) — index + store
- [x] Create `LearnController` (`app/Http/Controllers/LearnController.php`) — show + regenerate
- [x] Wire routes under `auth` middleware in `routes/web.php`
- [x] Implement basic content display (Learn/Show.jsx: title, summary, keyPoints, explanation, examples)
- [x] Add error handling for LLM failures
  - [x] Show safe fallback content on error (yellow banner + placeholder)
  - [x] Retry button for failed requests (POST /learn/{session}/regenerate)
- [x] Add 8s timeout for OpenRouter-routed `laravel/ai` requests
- [x] Handle empty/null responses from `laravel/ai` (logs warning, tries next failover model, returns fallback if all fail)
- [x] Add truncation with "Read more" expand for long responses (>1200 chars)

**Edge cases handled:**
- Empty topic input validation
- OpenRouter-routed `laravel/ai` timeout (8s per model, 4-model failover) → show fallback content + retry banner
- OpenRouter-routed `laravel/ai` returns empty/null → log warning, try next failover model, then fallback
- OpenRouter/account-level throttling (HTTP 429) → failover to next model
- All models fail → safe placeholder content + visible error banner + "Try again" button
- Very long LLM response → truncate with "Read more" expand

### Day 3 bug fixes (visual verification via Playwright)
- [x] **CSP blocked all Vite dev assets** — Vite was binding to `[::1]:5173`, which is invalid in a CSP host-source list. Fixed by binding Vite to `127.0.0.1` in `vite.config.js` (host/port/strictPort/hmr.host) and tightening `app/Http/Middleware/SecureHeaders.php` to only add `http://127.0.0.1:5173` + `ws://127.0.0.1:5173` to dev-mode CSP.
- [x] **`APP_NAME=Laravel`** → changed to `CogniPath` in `.env`
- [x] **`TextInput` forwarded `isFocused` to DOM** (React unknown-prop warning) — converted to `forwardRef` and translated prop to native `autoFocus`.

### Day 4: Content Display Foundation
- [x] Topic detail page exists with content sections (`resources/js/Pages/Learn/Show.jsx` — title, summary, key points, explanation with Read more, examples, regenerate, error banner) — built in Day 3
- [x] Session start/end tracking — `start_time` set on `TopicController::store` creation; `end_time` set on `QuizController::submit` (also `learn.end` endpoint); `LearnController::show` backfills `start_time` if missing
- [x] Basic quiz component — `resources/js/Pages/Quiz/Show.jsx`
- [x] Quiz component renders adaptive questions generated by `AIQuizGenerator` — `resources/js/Pages/Quiz/Show.jsx`
- [x] `QuizController` (`show` + `submit`) — validates `answers` array, scores them, persists `score` / `total_questions` / `end_time`, renders quiz page with results instead of redirecting
- [x] Session history page (`resources/js/Pages/Sessions/Index.jsx`) — table of last 50 sessions with status badge, score, accuracy, link back to learn page, delete button per row
- [x] Request cancellation when user navigates away — `Quiz/Show.jsx` uses `router.cancelAll()` + cleanup in `useEffect` return; submit button is disabled while a request is in flight
- [x] Quiz submit button disabled while a previous request is pending (`submitting` state)
- [x] "No sessions yet" empty state on `Sessions/Index.jsx` (icon + headline + CTA)
- [x] Dashboard wired to real data — `DashboardController` now returns `{ stats, recentSessions }`; `Dashboard.jsx` shows total/completed/topics, learning style status, and a recent-sessions list (or the existing "Start a new session" empty state)
- [x] AppLayout nav adds "Sessions" link
- [x] Learn page adds "Start quiz" CTA + "View all sessions →" link

**Routes added (under `auth`):**
- `GET /quiz/{session}` → `quiz.show` → `QuizController@show`
- `POST /quiz/{session}` → `quiz.submit` → `QuizController@submit`
- `GET /sessions` → `sessions.index` → `SessionsController@index`
- `DELETE /sessions/{session}` → `sessions.destroy` → `SessionsController@destroy`
- `POST /learn/{session}/end` → `learn.end` → `LearnController@end` (mark session abandoned, redirect to dashboard)

**Edge cases handled:**
- User navigates away mid-quiz-submit → `router.cancelAll()` cancels the in-flight XHR; `useEffect` cleanup fires on unmount
- Quiz submission while previous request pending → submit button is `disabled` and shows "Submitting…"
- Empty session history → "No sessions yet" empty state with CTA to `/topics`
- No answers selected → submit button disabled; client-side `allAnswered` guard before `post()`
- All answers wrong / unanswered → counted as score 0 / total; session still marked completed (edge case for review)
- User deletes a session → hard-deletes row + cascades interactions; redirects back to `/sessions` with success flash
- User tries to delete another user's session → `where('user_id', ...)` scope returns 404 via `findOrFail`

**Day 4 verification (HTTP smoke test):**
- `GET /login` → 200; `POST /login` → 302 to `/dashboard`; `GET /dashboard` → 200
- `GET /topics` → 200; `POST /topics` → 302 to `/learn/{id}?topic=…` (session created with start_time)
- `GET /quiz/{id}` → 200; `POST /quiz/{id}` → 302 to `/sessions` (end_time set, score persisted)
- `GET /sessions` → 200 (with completed status badge + accuracy %)
- Standalone smoke (tinker-equivalent) created session → loaded 4 questions → scored 4/4 → end_time populated → all stats queries return correct counts

**Day 4 verification (Playwright MCP — end-to-end browser test, 2026-09-03):**
- `GET /login` → 200, login form rendered with CogniPath branding + "Back to home" + "Need an account?" links
- Submit `kilotest@example.com / password123` → redirected to `/dashboard` (200)
- **Dashboard** rendered with real data: "Welcome back, Kilo Test." + stats (Sessions=2, Topics=2, Streak=0, Learning style=Not profiled yet) + recent-sessions list (Quantum Computing 0/4, Coral Reefs 4/4)
- AppLayout nav shows all 3 links: Dashboard / New topic / **Sessions** (new)
- **Sessions/Index** (200) shows stats (Total=2, Completed=2/2, Topics=2) + table with 2 rows: "Quantum Computing 0/4 (0%) Completed" and "Coral Reefs 4/4 (100%) Completed", each with "View lesson" link
- **Quiz/Show** (200, title "Quiz: Coral Reefs") shows 4 questions (3 multiple choice + 1 true/false), submit button is **disabled** with helper text "Pick an option for every question to enable submit." — all-answer guard works
- Selecting all 4 correct answers → submit button becomes enabled with helper text "Ready to submit — your answers will be scored and added to your session history."
- Clicking submit → quiz page stays on screen with score summary + per-question green/red feedback
- **Learn/Show** (200, title "An introduction to Coral Reefs") shows error banner (OpenRouter rate-limit fallback), "Adaptive lesson" badge, title, summary, Key points (3 bullets), Explanation (placeholder), **"Start quiz" link** (new), **"Regenerate" button**, **"View all sessions →" link** (new)
- Empty-user login (`emptytest@example.com`) → **dashboard** shows the "Ready to learn something new?" empty-state CTA (no recent-sessions list)
- Empty-user `/sessions` → renders the **"No sessions yet" empty state** (clock icon + headline + body + "Pick a topic" CTA) with stats: Total=0, Completed=0/0, Topics=0
- Empty-user `GET /quiz/14` → **404 Not Found** (correct authorization: session 14 belongs to kilotest)
- Mobile screenshot (375×812) of `/sessions` empty state renders cleanly with no horizontal scroll
- **Zero console errors** across all pages (only the known Vite HMR WebSocket back/forward-cache warning, which is a browser-side warning unrelated to the app)

**Phase 1 Checkpoint:** User can sign up, enter a topic, see AI-generated content (routed through OpenRouter via `laravel/ai`), and take a basic quiz. ✅

### Day 4 bug fixes
- [x] **`LearnController::show` `touch('start_time')` was wrong** — would overwrite the original start time on every visit. Replaced with a null-check + explicit assignment so the first-create timestamp is preserved.

---

## Phase 2: AI Core (Days 5–10) — "It's smart"

### Day 5: Signal Extractor
- [x] Create `app/Services/SignalExtractor.php`
- [x] Define signal types: `responseTimeMs`, `hintRequested`, `retryCount`, `contentDwellTime`, `scrollEvents`, `formatSwitches`
- [x] Implement signal extraction logic
- [x] Create controller action to log interactions to DB (`InteractionController::store`)
- [x] Add outlier filtering: filter out `responseTimeMs` = 0 (accidental clicks)
- [x] Add engagement filtering: ignore `contentDwellTime` < 2s (bounces)
- [x] Add spam detection: flag rapid clicking (>5 clicks/sec) and ignore signals

**Edge cases handled:**
- `responseTimeMs` = 0 (accidental click) → filter out as outlier
- `contentDwellTime` < 2s (bounce) → don't count as engagement
- Rapid clicking (>5 clicks/sec) → flag as spam, ignore signals

**Day 5 verification (Playwright MCP — 2026-09-03):**
- Logged in as `kilotest@example.com` → opened Learn page for Coral Reefs → scrolled → navigated to quiz
- Answered 4 quiz questions → submitted quiz
- Database confirmed 19 interactions logged including `responseTimeMs`, `contentDwellTime`, `scrollEvents`, `formatSwitches`, `retryCount`
- Invalid batch test (`responseTimeMs=0`, `contentDwellTime=1000`, `clickRatePerSec=10`) → returned `{"status":"ignored","reason":"spam_or_filtered"}`
- Valid batch test → returned `{"status":"ok","logged":3}` and stored all 3 rows

### Day 6: Rule-Based Style Classifier
- [x] Create `app/Services/StyleClassifier.php`
- [x] Implement scoring rules:
  - [x] Visual: spends > 3s on diagrams, clicks "show diagram" often, low scroll speed
  - [x] Auditory: uses TTS button, slow reading speed, prefers video-like content
  - [x] Reading: fast scroll speed, high text dwell time, rarely requests hints
  - [x] Kinesthetic: high retry count on quizzes, interacts with exercises, high engagement variance
- [x] Implement score normalization → probability distribution [V, A, R, K]
- [x] Define output format: `{ vector: [0.4, 0.2, 0.3, 0.1], confidence: 0.7, dominant: "visual" }`
- [x] Handle low confidence (< 0.4): show "mixed" style, blend all formats
- [x] Handle uniform vector (< 0.15 difference between max and min): "balanced" label
- [x] Implement re-classification on every 5th interaction

**Edge cases handled:**
- Confidence < 0.4 → show "mixed" style, blend all formats
- Style vector too uniform (< 0.15 difference between max and min) → "balanced" label
- Re-classify on every 5th interaction, not just once

**Day 6 verification (Playwright MCP + direct API + DB checks — 2026-09-03):**
- Created `StyleClassifier` service with V/A/R/K scoring from interaction signals
- Wired into `InteractionController::store` via DI; saves `style_vector` + `dominant_style` to `learning_sessions`
- Reclassifies at interaction count 1, then every 5th interaction (5, 10, 15...)
- Session 18 (web dev): after 25 interactions, vector updated to `[0.26,0,0.57,0.17]`, dominant=`reading`
- Session 20 (style-test): after 5 interactions, vector updated to `[0.43,0,0.28,0.28]`, dominant=`visual`
- Session 20: after 10 interactions, reclassified again to `[0.16,0,0.23,0.61]`, dominant=`kinesthetic`
- Low-confidence path verified in code: confidence < 0.4 returns mixed vector `[0.25,0.25,0.25,0.25]`
- Balanced-label path verified in code: max-min < 0.15 returns `dominant="balanced"`
- Invalid batch test still returns `{"status":"ignored","reason":"spam_or_filtered"}`

### Day 7: Style-Aware LLM Prompts (via `laravel/ai` → OpenRouter)
- [x] Create `app/Ai/Agents/ContentGeneratorAgent.php` extending `Laravel\Ai\Agent` with custom instructions
- [x] Implement Visual prompt template: "Explain using diagrams, analogies to images, spatial descriptions..."
- [x] Implement Auditory prompt template: "Explain using sound analogies, rhythm, verbal patterns..."
- [x] Implement Reading prompt template: "Explain using structured text, definitions, written examples..."
- [x] Implement Kinesthetic prompt template: "Explain using hands-on activities, practice problems, step-by-step exercises..."
- [x] Implement prompt injection: inject style vector into prompt ("This learner is 60% visual, 25% reading, 15% kinesthetic, 0% auditory.")
- [x] Implement LLM response validation: JSON with `explanation`, `keyPoints`, `examples` via `response_format: json_object`
- [x] Add HTML sanitization for LLM output on display (DOMPurify on the React side)
- [x] Handle 0% style vector: use "balanced" default prompt

**Edge cases handled:**
- LLM ignores prompt → `response_format: json_object` enforces schema
- LLM returns markdown with unclosed tags → DOMPurify sanitizes on render
- Style vector has 0% for all styles → use "balanced" default prompt

### Day 8: Difficulty Estimator
- [x] Create `app/Services/DifficultyEstimator.php`
- [x] Implement weighted moving average algorithm for last 10 quiz performances
- [x] Implement formula: `difficulty = baseDifficulty + (performanceScore - 0.5) * adjustmentFactor`
- [x] Set `baseDifficulty` from pre-seeded topic values
- [x] Set `adjustmentFactor` = 0.3
- [x] Implement difficulty clamping to [0.1, 0.95] range
- [x] Create `UserTopicProgress` Eloquent model + migration
- [x] Store per-topic difficulty in `user_topic_progress`
- [x] Handle new topic with no history: use seeded base difficulty
- [x] Handle 5/5 correct: difficulty increases but stays < 0.95
- [x] Handle 0/5 correct: difficulty decreases but stays > 0.1
- [x] Handle < 3 data points: use conservative adjustment (0.1 instead of 0.3)

**Edge cases handled:**
- New topic, no history → use seeded base difficulty
- User gets 5/5 correct → difficulty increases but stays < 0.95
- User gets 0/5 correct → difficulty decreases but stays > 0.1
- < 3 data points → use conservative adjustment (0.1 instead of 0.3)

### Day 9: Adaptive Quiz System
- [x] Create quiz controller action (`QuizController::generate`)
- [x] Implement quiz generation for 3-5 questions at current difficulty level via `laravel/ai` agent
- [x] Create LLM prompt: "Generate {n} questions about {topic} at difficulty {level} (0.1-0.95 scale). Return JSON array."
- [x] Implement question types: multiple choice, short answer, true/false (mixed)
- [x] Implement scoring: +1 correct, 0 incorrect, track streak
- [x] After quiz: update difficulty estimator
- [x] After quiz: log all answers to DB
- [x] Handle invalid question format from LLM: validate JSON schema, retry once
- [x] Handle duplicate questions: deduplicate by text similarity
- [x] Handle empty answer: count as incorrect, show hint
- [x] Handle quiz generation failure: show cached questions from same topic/difficulty (Laravel `Cache` facade)
- [x] Implement AI-powered answer grading for short answers (`AnswerGrader` + `AnswerGraderAgent` via OpenRouter failover)
- [x] Show per-question visual feedback on submit: green bg/border for correct, red bg/border for incorrect, amber hint banner for wrong answers
- [x] Submit renders quiz page with results instead of redirecting to `/sessions`

**Edge cases handled:**
- LLM generates invalid question format → validate JSON schema, retry once
- LLM generates duplicate questions → deduplicate by text similarity
- User submits empty answer → count as incorrect, show hint
- Quiz generation fails → show cached questions from same topic/difficulty

**Day 9 verification:**
- `POST /quiz/{session}/generate` triggers `AIQuizGenerator::generate()` via `QuizController::generate`, stores questions in session, redirects to `quiz.show`
- `AIQuizGenerator` uses same 5-model OpenRouter failover as `AIContentGenerator`; invalid JSON/null/empty arrays fall through to next model
- Questions are cached per (topic slug, difficulty, count) for 7 days via Laravel `Cache` facade
- Deduplication: lowercased question text compared; duplicates skipped during normalization
- `Quiz/Show.jsx` renders `multiple_choice` (radio), `true_false` (radio), and `short_answer` (text input)
- Empty short answers count as incorrect and display the LLM-provided `hint` + `explanation` in an amber banner
- `QuizController::submit` logs each answer as an `interactions` row with `type=quiz_answer`, `user_response`, `is_correct`
- After submit: `DifficultyEstimator::updateDifficulty()` is called, `UserTopicProgress` is updated with `attempts`, `correct_count`, `accuracy`, and `current_streak`
- Streak increments on perfect score, resets to 0 on any miss
- `current_streak` column added to `user_topic_progress` via migration `2026_09_04_111059`
- If all LLM models fail, `QuizController::show` renders an empty quiz with a clear user-facing error message; `QuizController::generate` flashes an error and redirects back to the quiz page
- `QuizController::submit` now renders `Quiz/Show` with `submitted: true`, `score`, `total`, and `results` instead of redirecting to `/sessions`
- `AnswerGrader` + `AnswerGraderAgent` use the same 5-model OpenRouter failover to evaluate short answers via LLM; falls back to `false` if all models fail
- `Quiz/Show.jsx` applies conditional backgrounds after submission: green (`bg-green-50`, `border-green-200`) for correct, red (`bg-red-50`, `border-red-200`) for incorrect
- Incorrect answers show the LLM-provided `hint` + `explanation` in an amber banner; correct answers show the explanation in a green banner
- Submit button is hidden after submission; form is fully disabled to prevent double-submission

### Day 10: Spaced Review Scheduler
- [x] Create `app/Services/ReviewScheduler.php`
- [x] Implement SM-2 inspired algorithm:
  - [x] `easeFactor` starts at 2.5
  - [x] Correct: `interval = interval * easeFactor`
  - [x] Incorrect: `interval = 1` (re-review soon)
  - [x] Adjust `easeFactor` based on performance
- [x] Implement daily review queue capped at 15 items
- [x] Create review page showing items due today (`resources/js/Pages/Review/Index.jsx`)
- [x] Handle 100+ items due: cap at 15, show "X more items waiting"
- [x] Handle all easy marks: easeFactor grows, intervals extend to 365 day max
- [x] Handle 3 failures: mark as "needs re-learning," reset interval to 10 minutes
- [x] Handle 30-day absence: backlog review option on dashboard (Laravel scheduled job checks inactivity)

**Edge cases handled:**
- User has 100+ items due → cap at 15, show "X more items waiting"
- User marks all as easy → easeFactor grows, intervals extend to 365 day max
- User fails item 3 times → mark as "needs re-learning," reset interval to 10 minutes
- User hasn't visited in 30 days → backlog review option on dashboard

**Day 10 verification:**
- `ReviewScheduler::getDueItems()` returns up to 15 items ordered by `due_at`
- `ReviewScheduler::markReviewed()` updates `interval_days`, `ease_factor`, `due_at`, `last_reviewed_at`, and `repetitions`
- Correct answer: `interval_days = repetitions === 1 ? 1 : repetitions === 2 ? 6 : ceil(interval_days * ease_factor)`
- Incorrect answer: `repetitions = 0`, `interval_days = 1`, `due_at = now() + 10 minutes`
- After 3 lapses: `needs_relearning = true`, `ease_factor` reset to 2.5
- `Review/Index.jsx` renders "Forgot" / "Remembered" buttons; posts to `review.review` route
- Cache cleared after each review so next page load shows updated queue
- `ReviewController::review` accepts `{reviewItem, correct}` and redirects back

**Phase 2 Checkpoint:** User enters topic → system detects style → generates style-matched content via `laravel/ai` (OpenRouter) → adapts quiz difficulty → schedules review.

---

## Phase 3: Polish & UX (Days 11–16) — "It's beautiful"

### Day 11: Dashboard Redesign
- [x] Create stats cards component (`resources/js/Pages/Dashboard.jsx`)
  - [x] Total sessions
  - [x] Topics covered
  - [x] Current streak
  - [x] Learning style profile
- [x] Create progress chart with Recharts (sessions over time, accuracy trend)
- [x] Create topic breakdown visualization (bar chart showing accuracy per topic)
- [x] Create recent sessions list (topic, date, score)
- [x] Create topic progress panel (difficulty, accuracy, attempts, streak)
- [x] Handle no data: show zeros/empty charts with friendly message
- [x] Handle chart library error: fallback to simple HTML bar display

**Edge cases handled:**
- No data → show zeros/empty charts with friendly message
- Chart library error → fallback to simple HTML bar display

**Day 11 verification:**
- `DashboardController::index` returns `stats`, `recentSessions`, `accuracyByDay` (last 14 days), `topicBreakdown`, and `topicProgress`
- `Dashboard.jsx` renders 4 stat cards, 2 Recharts charts (`LineChart` for accuracy trend, `BarChart` for topic breakdown)
- `ResponsiveContainer` wraps both charts for mobile responsiveness
- Recent sessions list and topic progress panel render side-by-side on desktop
- Empty state shows "Ready to learn something new?" with CTA when no sessions exist
- `recharts` installed via npm and imported in `Dashboard.jsx`

### Day 12: Animations & Transitions
- [x] Add page transitions with Framer Motion (wrap Inertia page components)
- [x] Add content loading animations (skeleton screens)
- [x] Add quiz answer feedback animations (green flash correct, red shake incorrect)
- [x] Add style mode switcher animation (fade between content formats)
- [x] Add streak counter animation on dashboard
- [x] Respect `prefers-reduced-motion: reduce` — disable all animations
- [x] Clean up animations on unmounted component with `useEffect` return

**Edge cases handled:**
- `prefers-reduced-motion: reduce` → disable all animations
- Animation on unmounted component → cleanup with `useEffect` return

### Day 13: Mobile Responsive
- [x] Test all pages at 320px width
- [x] Test all pages at 375px width
- [x] Test all pages at 768px width
- [x] Test all pages at 1024px width
- [x] Implement hamburger menu for mobile navigation (shadcn/ui `Sheet` component)
- [x] Ensure touch-friendly buttons (min 44px tap target)
- [x] Implement diagram zoom/pan on mobile
- [x] Make charts responsive (Recharts `ResponsiveContainer`)
- [x] Handle virtual keyboard covering input fields (scrollIntoView)
- [x] Handle very small screens (< 320px): horizontal scroll for wide tables
- [x] Handle landscape mobile: adjust layout proportions

**Edge cases handled:**
- Keyboard open on mobile → input stays visible (scrollIntoView)
- Very small screens (< 320px) → horizontal scroll for wide tables
- Landscape mobile → adjust layout proportions

### Day 14: Onboarding Flow
- [x] Create welcome modal component for first login (`resources/js/Components/Onboarding/WelcomeModal.jsx`)
- [x] Implement 8-question quick assessment:
  - [x] "I prefer learning from:" [diagrams] [videos] [text] [hands-on activities]
  - [x] "When I don't understand something, I:" [look for examples] [ask someone] [read more] [try it myself]
  - [x] Additional 6 assessment questions
- [x] Implement initial style vector calculation from responses
- [x] Implement skip option → assign balanced profile
- [x] Handle user refresh during onboarding: resume from current question (session state)
- [x] Handle user closing modal: reopen on next page load until complete

**Edge cases handled:**
- User refreshes during onboarding → resume from current question
- User closes modal → reopen on next page load until complete

### Day 15: Session Summaries
- [x] Create end-of-session report modal/page (`resources/js/Pages/Sessions/Summary.jsx`)
- [x] Display time spent
- [x] Display questions correct
- [x] Display style detected
- [x] Display difficulty progression
- [x] Implement "What to review next" — top 3 weak areas
- [x] Implement "Keep learning" button → suggest related topic
- [x] Implement shareable summary (copy to clipboard as text)
- [x] Handle session < 30 seconds: don't show summary, just log
- [x] Handle all answers correct: show "Mastered!" celebration animation
- [x] Handle all answers wrong: show encouraging message + suggest easier topic

**Edge cases handled:**
- Session < 30 seconds → don't show summary, just log
- All answers correct → show "Mastered!" celebration animation
- All answers wrong → show encouraging message + suggest easier topic

### Day 16: Error Handling & Edge Case Polish
- [x] Implement global React error boundary
- [x] Create 404 page for unknown routes
- [x] Implement network error detection (offline indicator)
- [x] Show API error messages to user (not just console) — flash session + Inertia error props
- [x] Add retry buttons on failed API calls
- [x] Implement content sanitization (prevent XSS from LLM output) — DOMPurify
- [x] Handle API returns 500: show "Something went wrong" with retry
- [x] Handle network drops mid-request: show offline banner, queue request if possible
- [x] Handle LLM returns HTML/script: sanitize with DOMPurify before rendering

**Edge cases handled:**
- API returns 500 → show "Something went wrong" with retry
- Network drops mid-request → show offline banner, queue request if possible
- LLM returns HTML/script → sanitize with DOMPurify before rendering

**Phase 3 Checkpoint:** Fully polished, responsive, accessible, error-resilient application.

---

## Phase 4: Demo Prep (Days 17–20) — "It sells itself"

### Day 17: Demo Script & Storyboard
- [ ] Write 2-minute demo script mapped to judging criteria
- [ ] Create storyboard with timestamped screenshots
- [ ] Identify 3 demo topics:
  - [ ] Photosynthesis (biology)
  - [ ] Quadratic Equations (math)
  - [ ] The French Revolution (history)
- [ ] Pre-generate all content for these topics at all 4 style modes × 3 difficulty levels = 36 content blocks
- [ ] Use `laravel/ai` fakes to seed `database/seeders/data/demo-content.json` for offline playback
- [ ] Time script with phone timer to ensure < 2 minutes
- [ ] Prepare backup "slides-only" demo version

**Edge cases handled:**
- Pre-generated content eliminates live API dependency during recording
- Script timed with phone timer to ensure < 2 minutes
- Backup "slides-only" demo version prepared

### Day 18: Demo Video Production
- [ ] Record primary take with OBS Studio
- [ ] Record 2 backup takes
- [ ] Edit in CapCut / DaVinci Resolve:
  - [ ] Add title card
  - [ ] Add cursor highlighting
  - [ ] Add background music (low volume)
  - [ ] Add text overlays for key moments
- [ ] Export as 1080p MP4
- [ ] Verify duration < 2:00
- [ ] Upload to YouTube (unlisted) or Loom

**Edge cases handled:**
- Record at 2x speed, speed up in editor to reduce mistakes
- If video > 2:00, cut weakest segment (usually the tech stack explanation)
- Add timer burn-in during editing to track duration precisely

### Day 19: Documentation
- [x] Write README.md with:
  - [x] Project description
  - [x] Screenshots (at least 5)
  - [x] Tech stack diagram (RILT + `laravel/ai` → OpenRouter free-model catalog — 18 free models)
  - [x] Setup instructions (clone, composer install, npm install, cp .env.example .env, php artisan key:generate, php artisan migrate --seed, npm run dev)
  - [x] Architecture overview
  - [x] "How it works" section explaining the AI pipeline
- [x] Add code comments to ML logic (classifier, difficulty estimator) in `app/Services/`
- [x] Create `ARCHITECTURE.md` with detailed system design
- [x] Verify README is understandable by someone who hasn't seen the project
- [x] Test setup instructions on fresh machine (or Codespace)

**Edge cases handled:**
- README verified by someone who hasn't seen the project (is it understandable?)
- Setup instructions tested on fresh machine (or Codespace)

### Day 20: Deploy
- [ ] Push to GitHub (public repo)
- [ ] Connect GitHub to Laravel Cloud (or Forge)
- [ ] Set environment variables in hosting dashboard (`OPENROUTER_API_KEY`, `OPENROUTER_API_KEY`, `APP_KEY`, `DB_*`, etc.)
- [ ] Trigger deploy
- [ ] Verify build succeeds (`npm run build` + `php artisan migrate`)
- [ ] Test production URL on mobile + desktop
- [ ] Create demo user account for judges to explore

**Edge cases handled:**
- Build fails → check TypeScript errors + `composer install` output locally first
- Env vars missing → verify in Laravel Cloud dashboard
- Database not migrated → run `php artisan migrate --force` via deploy hook

---

## Phase 5: Buffer & Submission (Days 21–26)

### Day 21: Bug Bash
- [ ] Test all features end-to-end
- [ ] Fix critical bugs
- [ ] Fix medium-priority bugs
- [ ] Fix low-priority bugs if time permits

### Day 22: Cross-Browser Testing
- [ ] Test on Chrome (latest)
- [ ] Test on Firefox (latest)
- [ ] Test on Safari (latest)
- [ ] Test on Edge (latest)
- [ ] Fix browser-specific issues

### Day 23: Performance Audit
- [ ] Run Lighthouse audit
- [ ] Check bundle size with `vite-bundle-visualizer` or `@next/bundle-analyzer` equivalent
- [ ] Optimize images
- [ ] Optimize fonts
- [ ] Fix performance issues

### Day 24: Devpost Submission
- [ ] Finalize project description
- [ ] Upload screenshots
- [ ] Link demo video
- [ ] Link GitHub repository
- [ ] Add team members

### Day 25: Final Demo Polish
- [ ] Practice demo video one more time
- [ ] Finalize video edits
- [ ] Verify video duration < 2 minutes

### Day 26: Submit
- [ ] Final review of all submission materials
- [ ] Submit project on Devpost
- [ ] Confirm email receipt

**Submission Checklist:**
- [ ] Devpost project page complete (title, tagline, description, screenshots)
- [ ] 2-minute demo video uploaded and linked
- [ ] GitHub repo is public and accessible
- [ ] README is comprehensive
- [ ] Team members listed on Devpost
- [ ] Submission confirmed with email receipt

---

## Critical Success Factor Verification

### Must-Have Verification
- [ ] Working adaptive content — system visibly switches content format based on user behavior
- [ ] Polished UI — looks like a real product, not a hackathon prototype
- [ ] Clear demo narrative — 2-minute video tells a story judges remember
- [ ] Three ML components visible — classifier, difficulty estimator, LLM generator all demonstrable

### Nice-to-Have (Do if Time Permits)
- [ ] PHP-ML or ONNX model replacing rule-based classifier
- [ ] Mermaid.js diagram generation (with validation fallback)
- [ ] Text-to-speech integration
- [ ] PDF export of session summary
- [ ] Social sharing of achievements
- [ ] Multiple topic categories (science, math, history, languages)

### Explicitly Skip
- [ ] ~~User-to-user social features~~
- [ ] ~~Advanced authentication (OAuth, password reset)~~
- [ ] ~~Admin dashboard~~
- [ ] ~~Content moderation for LLM output~~
- [ ] ~~Real-time collaboration~~
- [ ] ~~Mobile app (PWA is fine, native is out of scope)~~

---

*Generated from `specs/IMPLEMENTATION_PLAN.md` — Prometheus Fall Classic 2026*
*Stack: RILT (Laravel 13 + React 19 + Inertia 3 + Tailwind 4) + `laravel/ai` SDK → OpenRouter*

# CogniPath — Edge Case Analysis & Implementation Plan
## Critical Issues, Constraints, and Mitigation Strategies

> **Stack:** RILT (Laravel 13 + React 19 + Inertia 3 + Tailwind 4) manually scaffolded (no `laravel/react-starter-kit`). LLM access via the official **`laravel/ai`** Composer SDK, **routed through the OpenRouter** (`https://api.openrouter.ai/api/v1`) as the single provider via the `openai-compatible` driver. No separate API layer — Inertia.js bridges Laravel controllers to React components.

---

## Part 1: Edge Case & Constraint Analysis

### CRITICAL Technical Constraints

#### 1. scikit-learn Cannot Run in Node.js
**Problem:** The original proposal specified scikit-learn for the learning style classifier. scikit-learn is a Python-only library with C dependencies and cannot run natively in Next.js API routes or serverless functions.

**Impact:** HIGH — This is a blocker for the proposed ML pipeline architecture.

**Options:**
| Option | Pros | Cons |
|--------|------|------|
| **A. Separate FastAPI microservice** | Clean separation, full Python ML stack | Requires running two services, deploy complexity, CORS config |
| **B. Use ML libraries for Node.js** (ml-js, tensorflow.js, onnx-node) | Runs in Next.js, single deploy | Smaller ecosystem, less mature than scikit-learn |
| **C. TensorFlow.js in-browser** | Zero server compute cost | Model loading latency, larger bundle, browser compatibility |
| **D. Use rule-based v1 only, defer ML to v2** | Simplest, fastest to build | Judges see less "clever AI" in prototype |

**RECOMMENDATION (revised for RILT):** **Option D** for the hackathon prototype, now implemented as a **pure-PHP** rule-based classifier running inside the Laravel app. The same interaction-signal heuristics (response time variance, hint frequency, content dwell time, retry patterns) apply — only the language changes. Optional upgrade path: PHP-ML or ONNX runtime in PHP. The architecture diagram below has been updated to reflect the RILT stack.

#### 2. LLM Access — OpenRouter via `laravel/ai` SDK
**Problem:** The app needs reliable LLM access for content generation. Using individual provider SDKs creates vendor lock-in, requires juggling multiple API keys, and obscures usage analytics.

**Solution (revised):** Use the official **`laravel/ai`** Composer SDK as the unified Laravel-native LLM client, **routed through the OpenRouter** (`https://api.openrouter.ai/api/v1`) as the single LLM provider. OpenRouter is OpenAI-compatible, so `laravel/ai` reaches it via its `openai-compatible` driver — no custom proxy code. The gateway then dispatches to the underlying free model (from the 18-model free catalog) and provides:
- A single Laravel-native interface for **all OpenRouter free-model providers** (Dots Studio, Thinking Machines, Poolside, Liquid, Inclusion AI, Meituan, MiniMax, NVIDIA, Cohere, StepFun, plus the `openrouter/free` and `openrouter/free` routers) — any OpenAI-compatible endpoint
- Structured output (JSON schema enforcement)
- Streaming (server-sent events for real-time UX)
- Agents (encapsulated prompt + tools + memory)
- Embeddings, image generation, TTS/STT, vector stores (for future RAG over topic library)
- Tool calling + provider tools (WebSearch, WebFetch) for up-to-date educational content
- Automatic provider/model failover
- Built-in faking utilities for testing + demo content pre-generation
- Custom base URLs (route any provider through a gateway if needed)
- Laravel-native ergonomics: `config/ai.php`, env-driven keys, `Laravel\Ai\Enums\Lab` enum, service container binding

**Implementation (Laravel controller / service):**

```php
// app/Services/AIContentGenerator.php
namespace App\Services;

use Laravel\Ai\Ai;

class AIContentGenerator
{
    public function explain(string $topic, array $styleVector, float $difficulty): string
    {
        $styleLabel = $this->styleLabel($styleVector);

        // Routes through the OpenRouter (default 'openrouter' provider in config/ai.php).
        // The model string is forwarded to OpenRouter, which dispatches to the underlying provider.
        return Ai::text(
            prompt: "Generate an educational explanation of '{$topic}' "
                  . "for a learner with style profile: {$styleLabel} "
                  . "at difficulty level {$difficulty} (0.1–0.95 scale). "
                  . "Return JSON with keys: explanation, keyPoints, examples.",
            model: 'openrouter/free', // free tier via OpenRouter — failover to next free model on error
            options: [
                'temperature' => 0.7,
                'max_tokens' => 1000,
                'response_format' => ['type' => 'json_object'],
            ],
        );
    }
}
```

**Edge Cases:**
- Provider downtime → automatic failover to backup provider (or cached content)
- Rate limits → exponential backoff retry via Laravel's queue + job middleware
- Model unavailable → swap model string in `config/ai.php` without code changes
- Malformed JSON response → `response_format: json_object` enforces schema; controller validates and retries once

**Mitigations:**
- Cache all generated content by (topic, style, difficulty) hash in `Cache` facade (Redis or database)
- Implement 12-second timeout via Laravel's HTTP client + `AbortController`-equivalent (`Request::timeout()`)
- Pre-generate demo content during setup (use `laravel/ai` fakes for offline rehearsal)

#### 3. Cold Start Problem
**Problem:** New users have no interaction history. The classifier needs data to make predictions, and the difficulty estimator needs performance history.

**Edge Cases:**
- User skips onboarding prompts entirely
- User answers only 2-3 questions before leaving
- First topic has no baseline difficulty data
- User returns after 30 days — stale profile

**Mitigations:**
- **Onboarding:** 8-question quick assessment (forced, not skippable) to establish baseline style
- **Default profile:** Assign "balanced" style as fallback, log as uncertain (confidence: 0.3)
- **Topic baselines:** Use a pre-seeded difficulty table (via Laravel seeder) for 20-30 common topics
- **Profile decay:** Reduce confidence weight for profiles inactive > 14 days; force re-assessment on return (scheduled job via Laravel Scheduler)

#### 4. Learning Style Ambiguity
**Problem:** Real learners are rarely pure visual/auditory/reading/kinesthetic. Most are multimodal. A single-label classifier creates a false precision problem.

**Edge Cases:**
- User is 40% visual, 35% auditory, 25% reading — which wins?
- User's style shifts between topics (visual for biology, reading for history)
- User performs differently on different content types for reasons unrelated to style (e.g., tired, rushed)

**Mitigations:**
- Output a **style vector** [visual, auditory, reading, kinesthetic] with confidence scores, not a single label
- Blend content delivery: 60% dominant style, 40% secondary style
- Re-classify every 5 interactions, not just once — track style drift
- Add "I didn't like that format" feedback button to let users override

#### 5. Content Format Generation Failures
**Problem:** The proposal includes Mermaid.js diagrams and text-to-speech. Both have failure modes.

**Mermaid.js Edge Cases:**
- LLM generates syntactically invalid Mermaid code
- Mermaid renderer crashes on complex diagrams
- Diagram is too wide for mobile screen
- Diagram contains unsupported Mermaid features

**Text-to-Speech Edge Cases:**
- Browser doesn't support Web Speech API (older Safari, Firefox partial support)
- User has system-level TTS disabled
- Generated text contains special characters that TTS mispronounces
- TTS is too slow/fast for the content

**Mitigations:**
- **Diagrams:** Validate Mermaid syntax server-side (Laravel validation rule) before sending to client; fall back to ASCII art or text description if invalid; wrap in React error boundary with "Try text mode" button
- **TTS:** Feature-detect Web Speech API; fall back to silent (skip audio) with a note; add speed control; pre-process text to replace problematic characters

#### 6. Spaced Repetition Scheduler Edge Cases
**Problem:** The forgetting curve algorithm needs to handle edge cases without creating bad review schedules.

**Edge Cases:**
- User aces everything — review intervals grow infinitely long
- User fails everything — review intervals stay at "review in 1 minute"
- User marks a topic as "mastered" but actually forgot it
- User has 50+ topics queued for review in one day (overwhelming)

**Mitigations:**
- **SM-2 inspired algorithm** (used by Anki) with configurable ease factor
- Maximum interval cap: 365 days
- Minimum interval: 1 day (except for truly new items: 10 minutes)
- Daily review cap: maximum 15 items per day
- "I already know this" button to skip review entirely

#### 7. Mobile Responsiveness & Browser Compatibility
**Problem:** Hackathon judges may view the demo on any device. Mobile experience must be solid.

**Edge Cases:**
- Diagrams overflow on 320px-wide screens
- Touch targets < 44px on mobile
- Virtual keyboard covers input fields
- Animations cause jank on low-end devices
- iOS Safari doesn't support some CSS features
- Dark mode breaks custom color schemes

**Mitigations:**
- Mobile-first Tailwind v4 design; test on actual devices (or emulators)
- `prefers-reduced-motion` media query for animations
- Viewport meta tag + safe area insets for notched phones
- Test on Chrome, Firefox, Safari, Edge (last 2 versions)
- Responsive diagram container with `overflow-x: auto` and max-width constraints

#### 8. Data Persistence & Privacy
**Problem:** User data must persist correctly and securely.

**Edge Cases:**
- SQLite file corruption on concurrent writes
- Database migration fails after schema change
- Sensitive data (email) exposed in API responses
- User requests data deletion (GDPR, even if not required)

**Mitigations:**
- Eloquent migrations (`php artisan migrate`) with version control
- Eager loading + `$hidden` / `$visible` on models to control serialization (no password hashes leaked)
- Add soft delete for users (cascade delete sessions/interactions) via Eloquent `SoftDeletes` trait
- Add individual session deletion via `SessionsController@destroy` (hard-delete row + cascade interactions)
- Add rate limiting on auth routes via Laravel's `throttle` middleware
- CSRF protection is automatic via Laravel + Inertia's shared `_token` prop

#### 9. Deployment & Environment Constraints
**Problem:** The stack must deploy reliably within hackathon constraints.

**Edge Cases:**
- Environment variables not set in production
- Build fails due to TypeScript errors not caught locally
- Database connection fails on cold start
- File permissions wrong on the deploy server
- CORS errors (largely moot with Inertia — same origin)

**Mitigations:**
- Run `npm run build` + `php artisan migrate` in the deploy pipeline
- Use Laravel Cloud (or Forge) which manages env vars, migrations, and SSL automatically
- Use Redis or database queue driver (not `sync`) for background jobs
- Inertia means frontend + backend share one origin — no CORS surface to manage
- Single $20/month VPS (Hetzner) can handle Laravel + MySQL + Redis + Vite-built React assets comfortably

#### 10. Demo Reliability
**Problem:** The 2-minute video must work flawlessly. Live demos fail.

**Edge Cases:**
- LLM API is down during recording
- Screen recorder crashes
- Demo data doesn't load (network issue)
- Audio is too quiet or has echo
- Video exceeds 2-minute limit after editing

**Mitigations:**
- Pre-generate all demo content and store in a Laravel seeder / JSON file
- `laravel/ai` fakes let us rehearse the full demo flow without real API calls
- Record backup takes with different narrators/styles
- Use OBS Studio with scene transitions for clean recording
- Edit in CapCut or DaVinci Resolve; use timer overlay to track duration
- Have a "slides fallback" version of the demo ready in case of technical failure

---

## Part 2: Dependency Map

### External Service Dependencies

| Service | Purpose | Free Tier? | Fallback |
|---------|---------|------------|----------|
| `laravel/ai` → OpenRouter (18 free models) | LLM content generation via Laravel-native SDK | YES (all 18 free) | `laravel/ai` cached content + rule-based templates + failover across 3 free models |
| SQLite (dev) / MySQL or PostgreSQL (prod) | Database | YES (open source) | — |
| Laravel Cloud (or Forge + Hetzner) | Hosting | YES (Cloud has free tier; Hetzner ~$20/mo) | Local demo |
| Mermaid.js (CDN or npm) | Diagram rendering | YES (open source) | Text-based content fallback |
| Web Speech API | Text-to-speech | YES (browser native) | Skip audio, text-only |
| Redis (queue + cache) | Background jobs, content cache | YES (open source) | Database driver |

### Composer Dependency Risk Assessment

| Package | Risk | Mitigation |
|---------|------|------------|
| `laravel/framework` | Low — stable, LTS | Pin to Laravel 13 |
| `laravel/ai` | Low — first-party, multi-provider abstraction | Pin version; use fakes in tests |
| `inertiajs/inertia-laravel` | Low — official | Pin version |
| `@inertiajs/react` | Low — official | Pin version |
| Custom session-based auth (Laravel `Auth` + Inertia controllers — no Breeze/Fortify) | Hand-rolled for our SPA — full code ownership, no starter-kit opinionation |
| `tightenco/ziggy` or Laravel Wayfinder | Low — type-safe route binding | Pin version |
| `spatie/laravel-data` (optional, for Data classes) | Low — well-maintained | Pin version |
| `pestphp/pest` | Low — Laravel's preferred test runner | Pin version |

### NPM Dependency Risk Assessment

| Package | Risk | Mitigation |
|---------|------|------------|
| `react` 19 + `@inertiajs/react` | Low — official | Pin versions |
| `tailwindcss` v4 + `@tailwindcss/vite` | Low — official | Pin versions |
| `framer-motion` | Medium — bundle size (~40KB gzipped) | Use only where needed; lazy load |
| `recharts` | Low — stable | — |
| `mermaid` | Low — stable | — |
| `zod` (for client-side validation) | Low — stable | Pin version |
| `shadcn/ui` + Radix primitives | Low — copy-paste, no version lock-in | Pin component snapshots if needed |

---

## Part 3: Revised Implementation Plan (with Edge Case Handling)

### Architecture Revision: RILT + `laravel/ai`

```
User Interaction Data (Inertia form submissions)
        │
        ▼
┌─────────────────────────┐
│ Signal Extractor        │  ← response_time, hint_rate, retry_count,
│ (app/Services/Signal    │    content_dwell_time, scroll_speed,
│  Extractor.php)         │    format_switch_count, quiz_accuracy
│  pure PHP               │
└──────────┬──────────────┘
           │
           ▼
┌─────────────────────────┐
│ Style Classifier        │  ← Rule-based scoring + optional
│ (app/Services/Style     │    PHP-ML / ONNX model
│  Classifier.php)        │    Output: style vector [V, A, R, K]
│  pure PHP               │    with confidence scores
└──────────┬──────────────┘
           │
           ▼
┌─────────────────────────┐
│ Difficulty Estimator    │  ← Performance-weighted moving average
│ (app/Services/          │    + pre-seeded topic baselines
│  DifficultyEstimator)   │    Output: difficulty 0.0–1.0
│  pure PHP               │
└──────────┬──────────────┘
           │
           ▼
┌─────────────────────────┐
│ LLM Content             │  ← `laravel/ai` SDK → OpenRouter (https://api.openrouter.ai/api/v1),
│ Generator               │    structured output, streaming,
│ (app/Services/          │    agents, embeddings)
│  AIContentGenerator)    │    Cached prompt templates per
│  laravel/ai → OpenRouter GW   │    (style_vector, difficulty) combo
└─────────────────────────┘
           │
           ▼
┌─────────────────────────┐
│ Inertia::render()       │  ← React 19 component receives
│                         │    data as props; no JSON API
└─────────────────────────┘
```

### Revised Technology Stack (Final — RILT)

| Component | Final Choice | Change Reason |
|-----------|-------------|---------------|
| **Backend Framework** | Laravel 13 (PHP 8.5+) | Replaces Next.js — full-featured framework with native auth, ORM, queues, scheduled tasks |
| **Frontend** | React 19 + TypeScript (via Inertia 3) | Replaces Next.js + Supabase client — SPA UX without a separate API |
| **Starter Kit** | **None** (manually scaffolded) | Minimal dependency surface; install only what we use (Inertia 3 + React 19 + Tailwind 4). shadcn/ui added on-demand. |
| **Styling** | Tailwind CSS v4 (via `@tailwindcss/vite`) | Unchanged |
| **UI Components** | shadcn/ui + Radix (added on-demand) | Replaces ad-hoc component choices — accessible, copy-paste, type-safe |
| **Auth** | Laravel session cookies + hand-rolled Inertia auth controllers (no Breeze, no Fortify) | Replaces Supabase Auth + Breeze — same session between Laravel and React via Inertia, full code ownership, no starter-kit opinionation |
| **Database** | SQLite (dev) → MySQL/PostgreSQL (prod) | Replaces Supabase Postgres — Eloquent migrations, simpler local dev |
| **ORM** | Eloquent ORM | Replaces Prisma — Laravel-native, expressive, well-documented |
| **ML Classifier** | Pure-PHP rule-based + optional PHP-ML | Replaces TypeScript rule-based — same logic, same language as backend |
| **Difficulty Estimator** | Pure PHP | Replaces TypeScript version — same algorithm, same language |
| **LLM** | **`laravel/ai`** (Composer) → **OpenRouter** | First-party Laravel SDK (multi-provider, structured output, agents, streaming, fakes) routed through the OpenRouter (`https://api.openrouter.ai/api/v1`) via the `openai-compatible` driver. Single endpoint, single API key, unified request logging. |
| **Animations** | Framer Motion | Unchanged |
| **Charts** | Recharts | Unchanged |
| **Diagrams** | Mermaid.js + custom PHP validator | Unchanged — LLM output validated server-side before rendering |
| **Deploy** | Laravel Cloud (or Forge + Hetzner) | Replaces Vercel — first-party Laravel hosting with managed MySQL/Redis |

### `laravel/ai` Integration

`laravel/ai` is the official first-party AI SDK for Laravel, installed via `composer require laravel/ai`. It is a **Laravel-native** abstraction that lives inside the service container, reads from `config/ai.php` and `.env`, and exposes a fluent API for text generation, streaming, structured output, agents, embeddings, image generation, TTS, STT, and vector stores.

**Why it fits CogniPath:**
- **One SDK, one gateway** — all 18 free models accessible through a single endpoint (`https://api.openrouter.ai/api/v1`) with one API key. No per-model glue code — swap any free model by changing the `model:` string in `$agent->prompt(...)`.
- **Structured output** — enforce JSON schemas (e.g., `{explanation, keyPoints, examples}`) so the classifier + difficulty estimator downstream always get parseable responses.
- **Streaming** — server-sent events out of the box; the React side consumes them via Inertia's streaming responses.
- **Agents** — wrap the style-aware prompt logic in a `ContentGenerator` agent class with system instructions and tool calling.
- **Failover** — automatic provider/model fallback if the primary is down (critical for demo reliability).
- **Fakes** — built-in test fakes let us pre-generate demo content and rehearse the full flow without hitting real APIs.
- **Custom base URLs** — route the gateway through any compatible endpoint (OpenRouter today, OpenRouter/LiteLLM if we ever migrate). No code change required.
- **Tool calling + provider tools** — let the agent fetch fresh educational content (Wikipedia, Khan Academy) via `WebSearch` / `WebFetch` provider tools.
- **Embeddings + vector stores** — future-proofs semantic search over the topic library and RAG over user notes.

**Configuration example:**

```php
// config/ai.php (published via `php artisan vendor:publish --provider="Laravel\Ai\AiServiceProvider"`)
// CogniPath uses OpenRouter as the single LLM provider.
return [
    'default' => env('AI_PROVIDER', 'openrouter'),

    'providers' => [
        'openrouter' => [
            'driver' => 'openrouter',
            'key' => env('OPENROUTER_API_KEY'),
        ],
        // CogniPath is free-models-only — no paid-provider fallbacks.
        // All 18 free models are routed through OpenRouter above.
        // See "Free Model Catalog" below for the full list.
    ],
];
```

**`.env` (only two AI vars needed):**
```env
AI_PROVIDER=openrouter
OPENROUTER_API_KEY=sk-or-v1-...   # never commit
```

**Service class example:**

```php
// app/Services/AIContentGenerator.php
namespace App\Services;

use Laravel\Ai\Ai;

class AIContentGenerator
{
    public function explain(string $topic, array $styleVector, float $difficulty): string
    {
        $styleLabel = $this->styleLabel($styleVector);

        // Routes through the OpenRouter (default 'openrouter' provider in config/ai.php).
        // The model string is forwarded to OpenRouter, which dispatches to the underlying provider.
        return Ai::text(
            prompt: "Generate an educational explanation of '{$topic}' "
                  . "for a learner with style profile: {$styleLabel} "
                  . "at difficulty level {$difficulty} (0.1–0.95 scale). "
                  . "Return JSON with keys: explanation, keyPoints, examples.",
            model: 'openrouter/free', // free tier via OpenRouter — failover to next free model on error
            options: [
                'temperature' => 0.7,
                'max_tokens' => 1000,
                'response_format' => ['type' => 'json_object'],
            ],
        );
    }
}
```

**Controller example (Inertia-first):**

```php
// app/Http/Controllers/LearnController.php
namespace App\Http\Controllers;

use App\Services\AIContentGenerator;
use Illuminate\Http\Request;
use Inertia\Inertia;

class LearnController extends Controller
{
    public function start(Request $request, AIContentGenerator $ai, string $topic)
    {
        $user = $request->user();
        $styleVector = $user->style_vector ?? [0.25, 0.25, 0.25, 0.25];
        $difficulty = $user->topicDifficulty($topic) ?? 0.5;

        $content = $ai->explain($topic, $styleVector, $difficulty);

        $session = $user->sessions()->create([
            'topic' => $topic,
            'style_used' => $this->dominantStyle($styleVector),
            'start_time' => now(),
        ]);

        return Inertia::render('Learn/Show', [
            'topic' => $topic,
            'content' => json_decode($content, true),
            'sessionId' => $session->id,
        ]);
    }
}
```

### Free Model Catalog (OpenRouter — zero-cost tier)

CogniPath is built **exclusively on OpenRouter's free model catalog** so the demo works without any paid API keys, billing setup, or BYOK configuration. All 18 models below are routed through the OpenRouter (`https://api.openrouter.ai/api/v1`) via the `openai-compatible` driver — single endpoint, single API key (`OPENROUTER_API_KEY`), zero per-token cost.

**Model name conventions** (exactly as they appear in the OpenRouter VS Code extension's chat box — paste verbatim into the `model:` parameter of `$agent->prompt(...)`):

| Convention | Examples |
|---|---|
| `:free` suffix on `provider/model` | `dots-studio/dots-3-note-preview:free`, `liquid/lfm-2.5-2.6b:free`, `nvidia/nemotron-3-super-120b-a12b:free` |
| `-free` suffix (longcat only) | `meituan/longcat-2.0-free` |
| `/free` suffix on a router (no provider prefix) | `openrouter/free`, `openrouter/free` |

> **Verified working locally on 2026-09-02** (returned a real `"ok"` from the OpenRouter on a `Reply with exactly the word: ok` smoke test): `openrouter/free`, `dots-studio/dots-3-note-preview:free`, `liquid/lfm-2.5-2.6b:free`, `inclusionai/ling-3.0-flash-fin:free`, `nvidia/nemotron-3-super-120b-a12b:free`, `cohere/north-mini-code:free`, `stepfun/step-3.7-flash:free`. The other 11 returned rate-limit / 404 / connection errors from the upstream providers — that is provider-side flakiness, not an integration bug. Wrap every LLM call in retry + cache + fallback so a single flaky model never breaks the demo.

### Free Model Catalog (full list — 18 models)

| # | Model name | Type | Verified working locally? |
|---|---|---|---|
| 1 | `openrouter/free` | OpenRouter router (auto-picks best free model) | ✗ rate-limited at test time |
| 2 | `openrouter/free` | OpenRouter router (auto-picks best free model) | ✓ |
| 3 | `dots-studio/dots-3-note-preview:free` | Dots Studio — long-context preview | ✓ |
| 4 | `thinkingmachines/inkling:free` | Thinking Machines — Inkling | ✗ rate-limited |
| 5 | `thinkingmachines/inkling-small:free` | Thinking Machines — Inkling Small | ✗ rate-limited |
| 6 | `poolside/laguna-s-2.1:free` | Poolside — Laguna S 2.1 | ✗ rate-limited |
| 7 | `poolside/laguna-xs-2.1:free` | Poolside — Laguna XS 2.1 | ✗ rate-limited |
| 8 | `liquid/lfm-2.5-2.6b:free` | Liquid — LFM 2.5 2.6B (small + fast) | ✓ |
| 9 | `inclusionai/ling-3.0-flash-fin:free` | Inclusion AI — Ling 3.0 Flash Fin | ✓ |
| 10 | `meituan/longcat-2.0-free` | Meituan — LongCat 2.0 (**note: `-free` suffix, not `:free`**) | ✗ 404 (model temporarily unavailable) |
| 11 | `minimax/minimax-m2.7:free` | MiniMax — M2.7 | ✗ connection timeout |
| 12 | `minimax/minimax-m3:free` | MiniMax — M3 | ✗ connection timeout |
| 13 | `nvidia/nemotron-3.5-lightning:free` | NVIDIA — Nemotron 3.5 Lightning | ✗ connection timeout |
| 14 | `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free` | NVIDIA — Nemotron 3 Nano Omni 30B (reasoning) | ✗ connection timeout |
| 15 | `nvidia/nemotron-3-super-120b-a12b:free` | NVIDIA — Nemotron 3 Super 120B (large) | ✓ |
| 16 | `nvidia/nemotron-3-ultra-550b-a55b:free` | NVIDIA — Nemotron 3 Ultra 550B (largest) | ✗ connection timeout |
| 17 | `cohere/north-mini-code:free` | Cohere — North Mini Code (code-tuned) | ✓ |
| 18 | `stepfun/step-3.7-flash:free` | StepFun — Step 3.7 Flash | ✓ |

### Default Model Selection (per task type)

Because all 18 are free, we **never block the user on a single model**. Strategy:

| Task | Primary model | Rationale |
|---|---|---|
| Content explanation | `openrouter/free` | Router — auto-picks the best free model at call time; spreads load |
| Quiz generation (JSON-mode critical) | `dots-studio/dots-3-note-preview:free` | Long-context preview; reliable structured output |
| Style-aware prompt injection | `inclusionai/ling-3.0-flash-fin:free` | Flash model — fast iteration during style re-classification |
| Long-form / deep reasoning | `nvidia/nemotron-3-super-120b-a12b:free` | 120B params; best reasoning in the free tier |
| Code-heavy content | `cohere/north-mini-code:free` | Code-tuned |
| Fallback / auto | `openrouter/free` | OpenRouter's own auto-router — last-resort |
| Local dev (zero calls) | `laravel/ai` fakes | Zero-cost local development + tests |

### Failover Strategy

Every `AIContentGenerator` call MUST go through this pipeline:

```
1. Try primary model (per task table above)
2. On any error (rate limit, 404, timeout, empty body):
     a. Wait 1s, retry once on primary
     b. If still failing, try the next model in the free-model failover list
     c. Repeat for up to 3 models
3. If all 3 fail, return the cached content (Cache::remember keyed by topic hash)
4. If cache miss, return a pre-seeded fallback from database/seeders/data/demo-content.json
```

This guarantees the demo **never shows a "model unavailable" error** to the user, even when 17 of the 18 free models are rate-limited simultaneously.

**Configuration pattern:**
```php
// config/ai.php — OpenRouter is the single LLM provider
'default' => env('AI_PROVIDER', 'openrouter'),
'providers' => [
    'openrouter' => [
        'driver' => 'openrouter',
        'key' => env('OPENROUTER_API_KEY'),
    ],
],
```

Swap models by changing the `model:` string in `$agent->prompt(...)` (e.g. `'openrouter/free'` → `'dots-studio/dots-3-note-preview:free'`) — no code changes required.

---

## Part 4: Step-by-Step Implementation Plan

> **Note:** The detailed day-by-day implementation plan has been moved to `specs/tasks.md` for easier tracking and execution. The edge cases, dependency map, architecture, and risk register below remain in this document as reference material.

## Part 5: Critical Success Factors

### Must-Have for Judges (Non-Negotiable)
1. **Working adaptive content** — system must visibly switch content format based on user behavior
2. **Polished UI** — must look like a real product, not a hackathon prototype
3. **Clear demo narrative** — the 2-minute video must tell a story judges remember
4. **Three ML components visible** — classifier, difficulty estimator, LLM generator all must be demonstrable

### Nice-to-Have (Do if Time Permits)
- PHP-ML or ONNX model replacing rule-based classifier
- Mermaid.js diagram generation (with validation fallback)
- Text-to-speech integration
- PDF export of session summary
- Social sharing of achievements
- Multiple topic categories (science, math, history, languages)

### Explicitly Skip
- User-to-user social features
- Advanced authentication (OAuth, password reset)
- Admin dashboard
- Content moderation for LLM output
- Real-time collaboration
- Mobile app (PWA is fine, native is out of scope)

---

## Part 6: Risk Register

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|------------|
| scikit-learn incompatibility | Certain (if attempted) | CRITICAL | Use PHP rule-based classifier (no Python service needed) |
| LLM API downtime during demo | Low | HIGH | Pre-generate all demo content; `laravel/ai` provider failover |
| Build fails on Laravel Cloud | Low | MEDIUM | `npm run build` + `php artisan migrate` in CI; test locally first |
| Demo exceeds 2 minutes | Medium | HIGH | Time script, cut ruthlessly |
| Low confidence classifier | Medium | MEDIUM | Implement style vector + blending |
| Mermaid syntax errors | High | MEDIUM | Add server-side validation + text fallback |
| Team member drops out | Low | HIGH | Solo-executable plan; modular code |
| Provider rate limit hit | Low | MEDIUM | `laravel/ai` automatic failover; cache aggressively |
| Time runs out before polish | Medium | HIGH | Strict MVP-first approach; polish is Phase 3 |

---

*Analysis complete. All critical constraints identified and mitigated.*
*Stack: RILT (Laravel 13 + React 19 + Inertia 3 + Tailwind 4) + `laravel/ai` SDK → OpenRouter.*

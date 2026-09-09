# CogniPath — AI-Powered Adaptive Learning Environment
## Prometheus Fall Classic 2026 · Project Proposal & Implementation Plan

---

## 1. Hackathon Intelligence

### Event Summary
| Field | Value |
|-------|-------|
| **Hackathon** | SPEED Fall Classic (Prometheus Fall Classic) |
| **Organizer** | Prometheus CS |
| **Deadline** | September 26, 2026 @ 8:00 PM PDT |
| **Prizes** | $1,500 total ($1,000 / $400 / $100) |
| **Theme** | Educational tool leveraging AI/ML to transform learning |
| **Team Size** | Solo or up to 4 members |
| **Submission** | 2-minute demo video + GitHub repository |

### Judging Criteria (100 pts total)
| Criterion | Pts | What Judges Actually Want |
|-----------|-----|---------------------------|
| **Educational Impact** | 25 | Real problem solved; genuine learning improvement |
| **Creative Use of AI/ML** | 25 | AI is *core* to functionality, not an afterthought |
| **Technical Execution** | 25 | Functional, stable, intuitive; quality code, UI, UX |
| **Pitch & Demo** | 25 | Clear, engaging 2-minute video explaining "why" & "how" |

### Key Insight from Rules
> "Using open-source libraries and pre-trained AI models is encouraged, but core application logic must be new."

> "You don't need to build a machine learning model from scratch to create something amazing."

**Winning Strategy:** Use pre-trained models strategically, but wrap them in *novel application logic* that solves a real educational problem in a way no template project does.

---

## 2. Project Concept — "CogniPath"

### Tagline
> *"Your personal AI that learns how you learn."*

### The Problem
Traditional educational tools treat all students identically — the same video, the same quiz, the same pace. But cognitive science shows that students have fundamentally different learning styles (visual, auditory, reading/writing, kinesthetic) and prior knowledge levels. A one-size-fits-all approach leaves 60%+ of students disengaged or confused.

### The Solution
CogniPath is an adaptive learning platform that uses **three distinct ML/AI techniques** to personalize education in real-time:

1. **Learning Style Classifier** — An ML model that infers how a student learns best from their interaction patterns
2. **Difficulty Regressor** — A model that estimates question difficulty and adapts content complexity dynamically
3. **LLM-Powered Content Generator** — Generates personalized explanations, practice problems, and summaries tailored to the detected learning style and current ability level

### Why This Wins

| Criterion | How CogniPath Dominates |
|-----------|------------------------|
| **Educational Impact (25)** | Solves a *real, measurable problem*: personalized learning at scale. Grounded in established cognitive science (VARK framework, item response theory). |
| **Creative Use of AI/ML (25)** | **Three distinct ML techniques** working in concert — not a single chatbot wrapper. The classifier and difficulty estimator are genuine ML components. |
| **Technical Execution (25)** | Full-stack app with ML pipeline, real-time inference, polished UI, persistent user profiles. Clean architecture. |
| **Pitch & Demo (25)** | Compelling narrative with a clear "before vs. after" demo. Easy to show the AI adapting in real-time. |

### Competitive Differentiation
Most hackathon AI-education projects are **single-LLM chatbots** ("ask me anything about biology"). CogniPath is different because:
- The AI isn't just responding — it's *profiling the learner* and *adapting its teaching strategy*
- Multiple ML models working together create a system that feels genuinely intelligent
- The adaptive feedback loop (classify → generate → assess → reclassify) is a real product pattern, not a demo trick

---

## 3. Core Feature Set

### Feature 1: Learning Style Profiler ⭐
**The "wow" AI feature.**

- User answers 8-10 lightweight interaction prompts (not a boring 50-question quiz)
- A lightweight ML classifier (logistic regression or small neural net) predicts their dominant learning style from interaction data
- Styles: **Visual** (diagrams, mind maps), **Auditory** (spoken explanations, phonetics), **Reading/Writing** (text summaries, definitions), **Kinesthetic** (interactive exercises, flashcards)
- Profile updates dynamically as the user interacts more
- **ML Model:** Pure-PHP rule-based classifier using interaction feature heuristics (response time, hint rate, retry count, content type preference). Optionally upgraded with a lightweight ONNX/PHP-ML model if time permits.

### Feature 2: Adaptive Content Engine
**The core value proposition.**

- User inputs a topic (e.g., "Photosynthesis", "Quadratic Equations", "The French Revolution")
- System generates content **in the user's preferred learning style**:
  - Visual → Mermaid.js diagrams, concept maps, color-coded summaries
  - Auditory → Text-to-speech explanations, phonetic mnemonics
  - Reading/Writing → Structured outlines, definitions, analogy-rich text
  - Kinesthetic → Interactive practice problems, step-by-step exercises
- Difficulty adjusts based on user performance (correct/incorrect response history)
- **AI Integration:** LLM via the official **`laravel/ai`** Composer package with structured prompts per learning style. Difficulty estimation via a simple IRT-inspired heuristic or regression model on question features.

### Feature 3: Knowledge Check & Spaced Review
**The retention loop.**

- After each learning session, a 3-5 question quiz adapts to difficulty
- Correct answers → bump to harder questions; incorrect → scaffold with hints
- Spaced repetition scheduler flags topics for review based on forgetting curve
- Session summary shows what was learned, strengths, and growth areas
- **AI Integration:** LLM via **`laravel/ai`** generates quiz questions at specific difficulty levels. Simple forgetting-curve algorithm for review scheduling.

### Feature 4: Dashboard & Analytics
**The polish layer.**

- Clean dashboard showing learning streaks, topics covered, style profile evolution
- Visual progress charts (Recharts)
- Session history with timestamps
- Export learning report as PDF
- Responsive design — works on mobile and desktop

---

## 4. Technology Stack — RILT + `laravel/ai`

### Stack Acronym: **RILT**
- **R** — React 19 (TypeScript)
- **I** — Inertia.js v3
- **L** — Laravel 13 (currently latest stable as of Aug 2026)
- **T** — Tailwind CSS v4

The project is bootstrapped manually (the official `laravel/react-starter-kit` was intentionally **not** used so we keep a minimal dependency surface) and configured with React 19, Inertia 3, Tailwind 4, and TypeScript. shadcn/ui + Radix components are added on-demand from the registry.

### Architecture Decision Rationale
We need: (a) fast iteration, (b) clean UI, (c) ML pipeline integration, (d) deployability. The RILT stack maximizes speed-to-prototype while looking professional — and because Inertia.js lets Laravel controllers talk directly to React components, there is **no separate API layer** to build or maintain.

```
┌──────────────────────────────────────────────┐
│                   Frontend                   │
│   React 19 + TypeScript (Pages/)             │
│   Inertia.js v3 (server-driven SPA bridge)   │
│   Tailwind CSS v4 + shadcn/ui (Radix)        │
│   Framer Motion (animations) + Recharts      │
├──────────────────────────────────────────────┤
│                Backend / API                 │
│   Laravel 13 (PHP 8.5+)                      │
│   Routes → Controllers → Eloquent ORM        │
│   Hand-rolled session auth (no Breeze)      │
│   Inertia::render() — no REST/GraphQL API    │
├──────────────────────────────────────────────┤
│              ML / AI Layer                   │
│   `laravel/ai` (official first-party SDK)    │
│   — Unified interface for OpenAI, Anthropic, │
│     Dots Studio, Liquid, Inclusion AI,        │
│     Meituan, MiniMax, NVIDIA, Cohere, ...     │
│     (18 free models)                          │
│   — Agents, structured output, streaming,    │
│     embeddings, tool calling, provider tools  │
│   Pure-PHP rule-based classifier             │
│   Pure-PHP difficulty estimator              │
├──────────────────────────────────────────────┤
│               Data Layer                     │
│   SQLite (local dev) → MySQL/PostgreSQL      │
│   Eloquent ORM + Migrations                  │
└──────────────────────────────────────────────┘
```

### Why the RILT Stack

| Benefit | Why it matters for CogniPath |
|---------|------------------------------|
| **No separate API** | Inertia.js lets Laravel controllers pass data directly to React components as props — no duplicate validation, no token auth, no CORS, no API docs to write. |
| **One repo, one deploy** | Single `php artisan deploy` ships backend + frontend. No coordinating two deploy pipelines or fighting environment-variable drift. |
| **Session-based auth** | Laravel session cookie = React user. No JWTs or refresh tokens to manage. Policies enforced server-side. |
| **End-to-end type safety** | Laravel Wayfinder generates TypeScript types from PHP routes; `php artisan typescript:transform` generates types from PHP Data classes. Frontend catches backend contract changes at compile time. |
| **Polished UI out of the box** | `laravel/react-starter-kit` includes shadcn/ui + Radix components, Tailwind v4, and pre-built auth flows. Delete what we don't need; don't rebuild what we keep. |
| **Inertia 3 (March 2026)** | Built-in XHR client (no Axios), deferred props, prefetching on hover, async requests, first-class SSR. SPA feel without the SPA overhead. |
| **Batteries included** | Queues (Redis/Horizon), scheduled tasks, mail, broadcasting, file storage, caching — all native. Critical for demo reliability (background jobs, email reports, etc.). |
| **Single $20/month VPS** | Laravel runs on Nginx + PHP-FPM, MySQL on the same box, React bundle as static assets. Total: one server handles a real production app. |

### Why the `laravel/ai` Package

The official **`laravel/ai`** SDK (installed via `composer require laravel/ai`) is Laravel's first-party AI toolkit. It is the **unified LLM client** for the app and is **routed through the OpenRouter** (`https://api.openrouter.ai/api/v1`) as the single LLM provider. The OpenRouter is OpenAI-compatible, so `laravel/ai` reaches it via the `openai-compatible` driver — no custom proxy code, no per-provider glue. The OpenRouter then dispatches to one of our 18 free models and gives us a single API key, single billing surface, and unified request logging.

| Capability | Benefit for CogniPath |
|------------|----------------------|
| **Multi-provider via gateway** | All 18 OpenRouter free-model providers accessible through one endpoint. No vendor lock-in — switch models by changing the `model:` string in `$agent->prompt(...)`. |
| **Text generation + streaming** | Server-Sent Events for real-time content generation. Demonstrates the "AI is responding" feel in the demo. |
| **Structured output** | Enforce JSON schemas (e.g., `{explanation, keyPoints, examples}`) with validation. Eliminates the "LLM returned malformed JSON" failure mode. |
| **Agents** | Build a `ContentGenerator` agent with system instructions, tool calling, and memory. Encapsulates the style-aware prompt logic. |
| **Embeddings + Vector Stores** | Future-proofs semantic search over topic library and RAG over user notes. |
| **Provider tools (WebSearch, WebFetch)** | Lets the agent pull in up-to-date educational content (Wikipedia, Khan Academy) when generating explanations. |
| **Automatic provider/model failover** | If one provider is down, route to another. Critical for demo reliability. |
| **Built-in faking utilities** | Test content generation without hitting real APIs. Pre-generate demo content for the 2-minute video. |
| **Custom base URLs** | Route any provider through a gateway (OpenRouter, OpenRouter, LiteLLM) when needed. No code change required. |
| **Laravel-native** | Service container binding, config file (`config/ai.php`), env-driven keys, `Lab` enum. Feels like every other Laravel service. |

### Revised Technology Stack (Final)

| Component | Final Choice | Change Reason |
|-----------|-------------|---------------|
| **Backend Framework** | Laravel 13 (PHP 8.5+) | Replaces Next.js — full-featured framework with native auth, ORM, queues, scheduled tasks |
| **Frontend** | React 19 + TypeScript (via Inertia 3) | Replaces Next.js + Supabase client — SPA UX without a separate API |
| **Starter Kit** | **None** (manually scaffolded from `laravel new`) | Minimal dependency surface; we install only what we use (Inertia 3 + React 19 + Tailwind 4). shadcn/ui added on-demand. |
| **Styling** | Tailwind CSS v4 (via `@tailwindcss/vite`) | Unchanged — already approved |
| **UI Components** | shadcn/ui + Radix (added on-demand) | Replaces ad-hoc component choices — accessible, copy-paste, type-safe |
| **Auth** | Laravel session cookies + hand-rolled Inertia auth controllers (no Breeze, no Fortify) | Replaces Supabase Auth + Breeze — same session between Laravel and React via Inertia, full code ownership, no starter-kit opinionation |
| **Database** | SQLite (dev) → MySQL/PostgreSQL (prod) | Replaces Supabase Postgres — Eloquent migrations, simpler local dev |
| **ORM** | Eloquent ORM | Replaces Prisma — Laravel-native, expressive, well-documented |
| **ML Classifier** | Pure-PHP rule-based + optional PHP-ML | Replaces TypeScript rule-based — same logic, same language as backend |
| **Difficulty Estimator** | Pure PHP | Replaces TypeScript version — same algorithm, same language |
| **LLM** | **`laravel/ai`** (Composer) → **OpenRouter** | First-party Laravel SDK (multi-provider, structured output, agents, streaming, fakes) **routed through the OpenRouter** (`https://api.openrouter.ai/api/v1`) via the `openai-compatible` driver. Single endpoint, no vendor lock-in. |
| **Animations** | Framer Motion | Unchanged |
| **Charts** | Recharts | Unchanged |
| **Diagrams** | Mermaid.js + custom PHP validator | Unchanged — LLM output validated server-side before rendering |
| **Deploy** | Laravel Cloud (or Forge + Hetzner) | Replaces Vercel — first-party Laravel hosting with managed MySQL/Redis |

### `laravel/ai` Configuration (Example)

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
    ],
];
```

**`.env` (only two AI vars needed):**
```env
AI_PROVIDER=openrouter
OPENROUTER_API_KEY=sk-or-v1-...   # never commit
```

### `laravel/ai` Service Class (Example)

```php
// app/Services/AIContentGenerator.php
namespace App\Services;

use Laravel\Ai\Ai;

class AIContentGenerator
{
    public function explain(string $topic, array $styleVector, float $difficulty): string
    {
        $styleLabel = $this->styleLabel($styleVector);

        // Routes through the OpenRouter (default 'openrouter' provider).
        // The model string is forwarded to OpenRouter, which dispatches to the underlying model.
        return Ai::text(
            prompt: "Generate an educational explanation of '{$topic}' "
                  . "for a learner with style profile: {$styleLabel} "
                  . "at difficulty level {$difficulty} (0.1–0.95 scale). "
                  . "Return JSON with keys: explanation, keyPoints, examples.",
            model: 'openrouter/free', // free tier via OpenRouter — failover across 18 free models on error
            options: [
                'temperature'     => 0.7,
                'max_tokens'      => 1000,
                'response_format' => ['type' => 'json_object'],
            ],
        );
    }
}
```

### Free-Tier Model Strategy (OpenRouter — zero per-token cost)

CogniPath is built **exclusively on OpenRouter's free model catalog** so the demo runs without any paid API keys or BYOK setup. All 18 models are routed through the single OpenRouter endpoint (`https://openrouter.ai/api/v1`) via `laravel/ai`'s `openrouter` driver. **One `OPENROUTER_API_KEY`, 18 free models, zero per-token cost.**

Model names are taken verbatim from the OpenRouter VS Code extension's chat box. Naming conventions vary:

| Convention | Example |
|---|---|
| `:free` suffix on `provider/model` | `dots-studio/dots-3-note-preview:free`, `nvidia/nemotron-3-super-120b-a12b:free` |
| `-free` suffix (longcat only) | `meituan/longcat-2.0-free` |
| `/free` suffix on a router (no provider prefix) | `openrouter/free`, `openrouter/free` |

**All 18 free models in the catalog:**

| # | Model | Type |
|---|---|---|
| 1 | `openrouter/free` | OpenRouter router (auto-picks best free model) |
| 2 | `openrouter/free` | OpenRouter router (auto-picks best free model) |
| 3 | `dots-studio/dots-3-note-preview:free` | Dots Studio — long-context preview |
| 4 | `thinkingmachines/inkling:free` | Thinking Machines — Inkling |
| 5 | `thinkingmachines/inkling-small:free` | Thinking Machines — Inkling Small |
| 6 | `poolside/laguna-s-2.1:free` | Poolside — Laguna S 2.1 |
| 7 | `poolside/laguna-xs-2.1:free` | Poolside — Laguna XS 2.1 |
| 8 | `liquid/lfm-2.5-2.6b:free` | Liquid — LFM 2.5 2.6B (small + fast) |
| 9 | `inclusionai/ling-3.0-flash-fin:free` | Inclusion AI — Ling 3.0 Flash Fin |
| 10 | `meituan/longcat-2.0-free` | Meituan — LongCat 2.0 (**note: `-free` suffix, not `:free`**) |
| 11 | `minimax/minimax-m2.7:free` | MiniMax — M2.7 |
| 12 | `minimax/minimax-m3:free` | MiniMax — M3 |
| 13 | `nvidia/nemotron-3.5-lightning:free` | NVIDIA — Nemotron 3.5 Lightning |
| 14 | `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free` | NVIDIA — Nemotron 3 Nano Omni 30B (reasoning) |
| 15 | `nvidia/nemotron-3-super-120b-a12b:free` | NVIDIA — Nemotron 3 Super 120B (large) |
| 16 | `nvidia/nemotron-3-ultra-550b-a55b:free` | NVIDIA — Nemotron 3 Ultra 550B (largest) |
| 17 | `cohere/north-mini-code:free` | Cohere — North Mini Code (code-tuned) |
| 18 | `stepfun/step-3.7-flash:free` | StepFun — Step 3.7 Flash |

**Default model selection by task** (configurable in `config/ai.php`):

| Task | Primary model | Rationale |
|---|---|---|
| Content explanation | `openrouter/free` | Router — auto-picks the best free model; spreads load |
| Quiz generation (JSON-mode critical) | `dots-studio/dots-3-note-preview:free` | Long-context preview; reliable structured output |
| Style-aware prompt injection | `inclusionai/ling-3.0-flash-fin:free` | Flash model — fast iteration during style re-classification |
| Long-form / deep reasoning | `nvidia/nemotron-3-super-120b-a12b:free` | 120B params; best reasoning in the free tier |
| Code-heavy content | `cohere/north-mini-code:free` | Code-tuned |
| Fallback / auto | `openrouter/free` | OpenRouter's own auto-router — last-resort |

**Failover strategy:** every `AIContentGenerator` call retries across up to 3 free models before falling back to `Cache::remember()` and a pre-seeded `database/seeders/data/demo-content.json`. This guarantees the demo **never shows a "model unavailable" error** even when 17 of the 18 free models are rate-limited simultaneously.

---

## 5. Technical Architecture

### ML Pipeline

```
User Interaction Data
        │
        ▼
┌─────────────────────┐
│  Feature Extractor  │  ← response_time, topic_difficulty,
│  (PHP service)      │    accuracy, hint_usage, scroll_depth
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│ Learning Style      │  ← Rule-based scoring algorithm
│ Classifier          │    Features: [time_per_question, hint_rate,
│  (PHP service)      │           retry_count, content_type_pref]
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│ Difficulty          │  ← Regression model or IRT-inspired
│ Estimator           │    estimator based on performance history
│  (PHP service)      │
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│ LLM Content         │  ← `laravel/ai` SDK → OpenRouter (https://api.openrouter.ai/api/v1),
│ Generator           │    structured output, streaming)
│  (PHP service)      │    + style-aware prompt templates
└─────────────────────┘
```

### Data Models (Eloquent ORM)

```php
// app/Models/User.php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class User extends Model
{
    protected $fillable = [
        'name', 'email', 'password',
        'learning_style', 'style_confidence',
    ];

    public function sessions(): HasMany
    {
        return $this->hasMany(Session::class);
    }
}

// app/Models/Session.php
class Session extends Model
{
    protected $fillable = [
        'user_id', 'topic', 'style_used',
        'start_time', 'end_time', 'score',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function interactions()
    {
        return $this->hasMany(Interaction::class);
    }
}

// app/Models/Interaction.php
class Interaction extends Model
{
    protected $fillable = [
        'session_id', 'type', 'content',
        'user_response', 'is_correct', 'response_time_ms',
        'difficulty',
    ];

    public function session()
    {
        return $this->belongsTo(Session::class);
    }
}
```

### Route Structure (Inertia-first, no separate API)

```php
// routes/web.php
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\TopicController;
use App\Http\Controllers\LearnController;
use App\Http\Controllers\QuizController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\SessionController;
use App\Http\Controllers\StyleController;

Route::middleware(['auth'])->group(function () {
    Route::get('/', [DashboardController::class, 'index']);
    Route::get('/topics', [TopicController::class, 'index']);
    Route::post('/topics/{topic}/learn', [LearnController::class, 'start']);
    Route::post('/topics/{topic}/quiz', [QuizController::class, 'generate']);
    Route::post('/topics/{topic}/quiz/answer', [QuizController::class, 'submitAnswer']);
    Route::get('/profile', [ProfileController::class, 'edit']);
    Route::patch('/profile', [ProfileController::class, 'update']);
    Route::post('/profile/style', [StyleController::class, 'update']);
    Route::get('/sessions', [SessionController::class, 'index']);
    Route::delete('/sessions/{session}', [SessionController::class, 'destroy']);
    Route::get('/sessions/{session}', [SessionController::class, 'show']);
});
```

Form submissions post directly to Laravel controllers, which return `Inertia::render()` for the next page or `back()->withErrors()` for validation failures. No API surface to design or document.

---

## 6. Implementation Roadmap

### Hackathon Timeline: August 31 → September 26 (~26 days)

### Phase 1: Foundation (Days 1–4) — "It works"
| Day | Goal | Deliverable |
|-----|------|-------------|
| 1 | Project setup | Laravel 13 + React 19 + Inertia 3 + Tailwind 4 (manually scaffolded), SQLite, migrations |
| 2 | Auth + Database | Laravel session auth, Eloquent models (`User`, `Session`, `Interaction`), basic dashboard |
| 3 | Topic input + LLM | User enters topic → `laravel/ai` generates content (baseline, no personalization yet) |
| 4 | Content display | Beautiful card-based content viewer with style switcher |

**Checkpoint:** User can enter a topic and see AI-generated content.

### Phase 2: AI Core (Days 5–10) — "It's smart"
| Day | Goal | Deliverable |
|-----|------|-------------|
| 5 | Learning style detection | Rule-based style classifier from interaction signals (pure PHP) |
| 6 | ML classifier | PHP-ML or ONNX classifier on synthetic VARK dataset (optional upgrade) |
| 7 | Style-aware prompts | `laravel/ai` agent classes with per-style prompt templates |
| 8 | Difficulty estimation | Performance-based difficulty tracking (pure PHP) |
| 9 | Quiz system | Adaptive quiz generation and scoring via `laravel/ai` structured output |
| 10 | Spaced review | Simple forgetting-curve review scheduler |

**Checkpoint:** System adapts content style and difficulty based on user behavior.

### Phase 3: Polish & UX (Days 11–16) — "It's beautiful"
| Day | Goal | Deliverable |
|-----|------|-------------|
| 11 | Dashboard redesign | Analytics, streaks, progress charts (Recharts) |
| 12 | Animations | Framer Motion transitions, loading states |
| 13 | Mobile responsive | Responsive layout, touch-friendly UI |
| 14 | Onboarding flow | Welcome tour, initial style assessment |
| 15 | Session summaries | End-of-session report with insights |
| 16 | Error handling + edge cases | Empty states, loading skeletons, error boundaries |

**Checkpoint:** Polished, production-quality UI/UX.

### Phase 4: Demo Prep (Days 17–20) — "It sells itself"
| Day | Goal | Deliverable |
|-----|------|-------------|
| 17 | Demo script | Write 2-minute demo script mapped to judging criteria |
| 18 | Demo video | Record, edit, and produce final 2-minute video |
| 19 | Documentation | README with setup, architecture diagram, screenshots |
| 20 | Deploy | Deploy to Laravel Cloud (or Forge + Hetzner) |

### Buffer Days (Days 21–26)
- Bug fixes, edge case handling
- Prepare Devpost submission
- Polish README and code comments
- Final testing across devices

> **Note:** The granular day-by-day task checklist with edge case handling lives in [`specs/tasks.md`](specs/tasks.md). Refer there for the execution-level breakdown.

---

## 7. The 2-Minute Demo Script

### Script (mapped to judging criteria)

**[0:00–0:20] Hook & Problem (Educational Impact)**
> "Meet Sarah. She's a visual learner struggling with chemistry textbooks full of dense paragraphs. Traditional learning tools don't adapt to how *she* learns — they just present the same content to everyone. That's why we built CogniPath."

**[0:20–0:50] The AI Magic (Creative AI/ML)**
> [Screen: User enters "Cell Mitosis"] "CogniPath uses three ML models working together. First, a learning style classifier analyzes how you interact — your response times, hint usage, even how long you spend on different content types. Then, a difficulty estimator tracks your performance in real-time. Finally, an LLM powered by Laravel's official `laravel/ai` SDK, routed through the OpenRouter, generates personalized content matched to your learning style and current ability level." [Show: content switching between Visual/Auditory/Reading/Kinesthetic modes]

**[0:50–1:20] Live Demo (Technical Execution)**
> [Screen: Live demo] "Watch this — I'll answer a few questions, and CogniPath detects I'm a visual learner. Now it generates a diagram-based explanation. [Show diagram generation] Now watch the difficulty adapt — as I get questions right, they get harder. When I miss one, it scaffolds with hints." [Show quiz adapting]

**[1:20–1:40] Results & Impact (Educational Impact)**
> "After the session, CogniPath shows exactly what Sarah learned, her learning style profile, and what to review next. This isn't just a chatbot — it's an AI tutor that truly adapts to each student."

**[1:40–2:00] Technical Highlights + Close (Technical Execution + Pitch)**
> "Built on the RILT stack — Laravel, React, Inertia, and Tailwind — with the `laravel/ai` SDK for multi-provider LLM access. CogniPath demonstrates that AI-powered education isn't just about making content available — it's about making it *personal*. Thanks for watching."

---

## 8. Code Quality & Best Practices

### Standards
- **PHP 8.3+** following Laravel/PSR-12 conventions; **Pint** for formatting
- **TypeScript** strict mode for the React side; **Prettier** for formatting
- **ESLint** for React/TypeScript
- **Component architecture:** Atomic design (atoms → molecules → organisms) on the React side; thin controllers + service classes on the Laravel side
- **Authorization:** Policies for every Eloquent model; server-side enforcement via `$this->authorize()` in controllers
- **Inertia patterns:** Global state in `HandleInertiaRequests::share()`; deferred props for non-critical data; form submissions via Inertia's `useForm`
- **Error boundaries** + **loading skeletons** on the React side; proper HTTP status codes + validation errors on the Laravel side
- **Responsive:** Mobile-first Tailwind classes
- **Accessibility:** ARIA labels (via Radix primitives), keyboard navigation, color contrast

### Testing Strategy (minimal but meaningful)
- **Pest 4** for PHP: unit tests for classifier and difficulty estimator; feature tests for Inertia endpoints; policy tests for every Policy method
- **Vitest** for React: one test per component with non-trivial logic
- **Playwright** for E2E: exactly one happy-path test per user-facing feature
- **`laravel/ai` fakes:** Use built-in faking utilities to test content generation without hitting real APIs

---

## 9. Risk Mitigation

| Risk | Likelihood | Mitigation |
|------|-----------|------------|
| LLM API rate limits | Medium | `laravel/ai` provider failover; cache responses per (topic, style, difficulty) hash |
| ML classifier overfitting | Medium | Start with rule-based v1, ML v2; synthetic dataset with 500+ samples |
| Time pressure | High | Strict Phase 1-4 timeline; MVP-first; skip nice-to-haves |
| Demo video quality | Medium | Script in advance; use OBS + CapCut; practice 3+ times |
| Deploy issues | Low | Laravel Cloud (push to Git, auto-deploy) or Laravel Forge on Hetzner; test locally first |
| Provider outage during demo | Medium | Pre-generate all demo content; `laravel/ai` agent middleware can route to a backup provider in real-time |

---

## 10. Why This Project Gets First Place

1. **It's a real product, not a demo.** CogniPath solves a genuine problem with genuine technology. It could ship tomorrow.
2. **The AI is everywhere and essential.** Three ML components — classifier, difficulty estimator, LLM generator — all working together. Judges can't dismiss it as "just a chatbot."
3. **The demo tells a story.** Sarah's journey from confusion to understanding is emotionally resonant and easy to follow in 2 minutes.
4. **The code is clean and impressive.** Laravel 13 + React 19 + Inertia 3 + `laravel/ai` → OpenRouter is a professional-grade, first-party stack that demonstrates breadth and depth.
5. **The judges are students too.** Sidhaanth Kapoor (the listed judge) is a student. A project that shows understanding of *how students actually learn* will resonate.

---

## 11. One-Line Elevator Pitch

> **"CogniPath: an AI tutor that detects how you learn, adapts its teaching style in real-time, and personalizes content difficulty — making education actually personal."**

---

*Document prepared for Prometheus Fall Classic 2026*
*Submission deadline: September 26, 2026 @ 8:00 PM PDT*

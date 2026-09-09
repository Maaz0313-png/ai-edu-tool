# CogniPath

**Performance-based AI tutoring. Adaptive lessons and spaced review. No behavioral profiling.**

Tagline: *"CogniPath learns from what you know, not how you click."*

CogniPath generates short AI-driven lessons and quizzes for any topic, then schedules reviews based on demonstrated performance. The app is built on the **RILT** stack: **R**eact 19, **I**nertia 3, **L**aravel 13, and **T**ailwind 4. AI requests go through the official **`laravel/ai`** SDK routed via the **OpenRouter** (`https://api.openrouter.ai/api/v1`) using the `openai-compatible` driver.

---

## What it does

- **Pick any topic** — free-text input or suggested topics based on weak areas, review schedule, and new content.
- **Generate an adaptive lesson** — AI-generated explanation, key points, and examples.
- **Take a short quiz** — 3–7 adaptive questions depending on difficulty and content length.
- **Review spacing** — incorrect or uncertain items are scheduled for future review using an SM-2-inspired spaced repetition scheduler.
- **Track progress** — dashboard shows sessions, accuracy, topic breakdown, and recommended next topics.

The personalization engine is **performance-based**, not behavioral profiling. Difficulty adapts from quiz results, and review timing adapts from recall history.

---

## Tech stack

| Layer | Choice |
|-------|--------|
| Backend | Laravel 13 (PHP 8.5+) |
| Frontend | React 19 + TypeScript via Inertia 3 |
| Styling | Tailwind CSS v4 |
| UI | shadcn/ui + Radix primitives |
| AI | `laravel/ai` → OpenRouter (`openai-compatible` driver) |
| Database | SQLite (local) / MySQL or PostgreSQL (production) |
| Charts | Recharts |
| Animations | Framer Motion |
| Testing | Pest, Playwright |

No separate API layer is needed. Laravel controllers return `Inertia::render()` and React components receive props directly.

---

## Key features

### Adaptive lesson generation
`AIContentGenerator` sends a style-aware prompt to the LLM and returns structured JSON (`title`, `summary`, `keyPoints`, `explanation`, `examples`). Responses are cached per topic and difficulty for 7 days. A circuit breaker opens after repeated AI failures so users get a safe fallback instead of repeated errors.

### Adaptive quiz
`AIQuizGenerator` produces 3–7 multiple-choice, true/false, and short-answer questions. The count adapts to difficulty and learning needs. Answer keys stay server-side until submission. Short answers must be non-empty before submit. After submission, users see per-question feedback, hints, and explanations.

### Difficulty estimation
`DifficultyEstimator` uses a weighted moving average of recent quiz performance to adjust per-topic difficulty within `[0.1, 0.95]`. New topics fall back to seeded base difficulty.

### Spaced review
`ReviewScheduler` implements an SM-2-inspired algorithm:
- correct → interval grows by ease factor
- incorrect → reset to short retry interval
- 3 lapses → mark as needs relearning
- daily cap of 15 items

### Topic recommendations
`TopicRecommender` surfaces up to 5 suggestions from three sources:
1. weak areas (accuracy below 60%)
2. review-due items
3. topics not yet attempted

### Privacy and data controls
- AI disclosure on lesson pages
- privacy consent banner on first visit
- data export (`GET /dashboard/export`)
- learning data deletion from profile

---

## Architecture

```
Frontend
- React 19 + TypeScript
- Inertia 3 (server-driven SPA)
- Tailwind 4 + shadcn/ui
- Framer Motion + Recharts

Backend
- Laravel 13
- Hand-rolled session auth (no Breeze/Fortify)
- Controllers → Services → Eloquent
- Inertia::render() — no REST API

AI layer
- laravel/ai SDK
- OpenRouter (openai-compatible driver)
- 18 free models with automatic failover
- Circuit breaker + caching + fallbacks

Data
- Eloquent models: User, LearningSession, Interaction, Topic, ReviewItem, UserTopicProgress
- SQLite locally; MySQL/PostgreSQL in production
```

### Core models

- **LearningSession** — one learning attempt: topic, difficulty, start/end time, score
- **UserTopicProgress** — per-user per-topic: attempts, accuracy, streak, current difficulty
- **ReviewItem** — spaced repetition state: ease factor, interval, due date, repetitions
- **Interaction** — quiz answers and behavioral signals
- **Topic** — master topic list with base difficulty

---

## Getting started

### Prerequisites
- PHP 8.5+
- Composer
- Node.js + npm
- SQLite (or MySQL/PostgreSQL)

### Installation

```bash
composer install
npm install
cp .env.example .env
php artisan key:generate
php artisan migrate
```

### AI configuration

```env
AI_PROVIDER=openrouter
OPENROUTER_API_KEY=sk-or-v1-...
```

### Run locally

```bash
# Terminal 1
php artisan serve

# Terminal 2
npm run dev
```

Open `http://localhost:8000`.

### Run tests

```bash
php artisan test --compact
```

### Code style

```bash
vendor/bin/pint --format agent
```

---

## Security and privacy

- session-based auth with CSRF protection
- rate limiting on AI-heavy routes (`throttle:5,1` and `throttle:3,1`)
- answers and server-held keys are never exposed to the browser before submission
- AI content is labeled as machine-generated and not a substitute for trusted sources
- privacy consent, data export, and learning-data deletion are available from the profile page

---

## Status

Ready for demo and production use. Core study loop, spaced review, adaptive quizzes, AI disclosures, privacy controls, and error handling are implemented and verified.

---

*Built for Prometheus Fall Classic 2026*

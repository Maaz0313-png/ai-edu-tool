# CogniPath — Architecture

## Overview

CogniPath is a Laravel 13 + React 19 + Inertia 3 application that generates adaptive AI lessons and quizzes, then schedules spaced-repetition reviews. There is no separate API layer. Laravel controllers return `Inertia::render()` and React components receive props directly.

## High-level architecture

```
Browser
  │
  ▼
Inertia 3 bridge
  │
  ▼
Laravel 13 (routes → controllers → services)
  │
  ├─► Eloquent ORM → SQLite / MySQL
  │
  └─► laravel/ai SDK → OpenRouter → free LLMs
```

## Directory layout

| Path | Responsibility |
|------|-----------------|
| `app/Http/Controllers/` | Request handling, validation, Inertia responses |
| `app/Services/` | Business logic: content generation, quiz generation, grading, difficulty estimation, review scheduling, recommendations |
| `app/Ai/Agents/` | `laravel/ai` agent classes with prompt templates |
| `app/Models/` | Eloquent models |
| `database/migrations/` | Schema |
| `resources/js/Pages/` | Inertia page components |
| `resources/js/Components/` | Reusable UI components |
| `resources/js/Layouts/` | App and auth layouts |
| `resources/js/hooks/` | Client-side hooks (auth, interactions) |
| `routes/web.php` | Web routes |
| `config/ai.php` | LLM provider configuration |

## Request flow

### Lesson flow
1. `GET /topics` → `TopicController::index()` → renders topic picker with recommendations from `TopicRecommender`
2. `POST /topics` → `TopicController::store()` → creates `LearningSession`, redirects to `learn.show`
3. `GET /learn/{session}` → `LearnController::show()` → loads cached content or calls `AIContentGenerator::generate()`
4. `POST /learn/{session}/regenerate` → `LearnController::regenerate()` → clears session cache, redirects with `?regenerate=1`
5. `POST /learn/{session}/end` → `LearnController::end()` → marks session abandoned, redirects to dashboard

### Quiz flow
1. `GET /quiz/{session}` → `QuizController::show()` → loads cached questions or calls `AIQuizGenerator::generate()`
2. `POST /quiz/{session}/generate` → `QuizController::generate()` → regenerates questions
3. `POST /quiz/{session}` → `QuizController::submit()` → grades answers, updates difficulty, creates review items, renders results

### Review flow
1. `GET /review` → `ReviewController::index()` → shows due `ReviewItem`s from `ReviewScheduler::getDueItems()`
2. `POST /review/{reviewItem}/mark` → `ReviewController::mark()` → updates interval/ease/due date via `ReviewScheduler::markReviewed()`

## Data model

```
User
  ├── LearningSession (has many)
  │     ├── Interaction (has many)
  │     └── topic_id → Topic
  ├── UserTopicProgress (has many)
  │     └── topic_id → Topic
  └── ReviewItem (has many)
        └── topic_id → Topic
```

### Core tables

- `users` — profile, onboarding state, privacy consent
- `learning_sessions` — one attempt per topic
- `interactions` — quiz answers and interaction signals
- `topics` — master topic list with base difficulty
- `user_topic_progress` — per-user per-topic difficulty, accuracy, streak
- `review_items` — spaced repetition state

## AI layer

All AI requests go through `laravel/ai` agents routed via the OpenRouter (`openai-compatible` driver).

- `ContentGeneratorAgent` — generates lesson JSON
- `QuizGeneratorAgent` — generates quiz question JSON
- `AnswerGraderAgent` — evaluates short answers

Each service wraps the agent in a failover loop across multiple free models, with timeout, circuit breaker, cache, and fallback.

### Circuit breaker

`CircuitBreaker` opens after 5 consecutive failures for 60 seconds. While open, services return a safe fallback instead of attempting remote calls.

### Caching

- `AIContentGenerator` — 7-day cache keyed by topic + dominant style
- `AIQuizGenerator` — 7-day cache keyed by topic + difficulty + count

## Adaptation strategy

The app does **not** use learning-style behavioral profiling for personalization. Instead:

- **Difficulty** adapts from quiz performance via `DifficultyEstimator`
- **Review timing** adapts from recall history via `ReviewScheduler`
- **Topic recommendations** adapt from weak areas, review due dates, and untried topics via `TopicRecommender`

## Frontend

- React 19 pages in `resources/js/Pages/`
- Inertia 3 for navigation and form submission
- Tailwind 4 for styling
- shadcn/ui + Radix for accessible primitives
- Framer Motion for animations, respecting `prefers-reduced-motion`
- Recharts for dashboard charts

## Security and privacy

- Session-based auth with CSRF protection
- Rate limiting on AI routes
- Server-held answer keys; no correct answers exposed before submission
- AI content labeled as machine-generated
- Privacy consent, data export, and learning-data deletion available

## Testing

- Pest for backend tests
- Playwright for E2E browser verification

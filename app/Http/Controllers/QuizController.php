<?php

namespace App\Http\Controllers;

use App\Models\LearningSession;
use App\Models\ReviewItem;
use App\Models\Topic;
use App\Models\UserTopicProgress;
use App\Services\AIQuizGenerator;
use App\Services\AnswerGrader;
use App\Services\DifficultyEstimator;
use App\Services\ReviewScheduler;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class QuizController extends Controller
{
    public function show(Request $request, int $session): Response
    {
        $sessionModel = LearningSession::where('user_id', $request->user()->id)
            ->findOrFail($session);

        $topic = $sessionModel->topic;

        $difficulty = $topic?->base_difficulty ?? 0.5;

        $progress = UserTopicProgress::firstOrNew([
            'user_id' => $request->user()->id,
            'topic_id' => $topic?->id,
        ]);

        if ($progress->exists && $progress->difficulty > 0) {
            $difficulty = $progress->difficulty;
        }

        $sessionKey = 'quiz_questions:'.$session.':'.$request->user()->id;
        $questions = $request->session()->get($sessionKey);
        $error = null;

        if (empty($questions)) {
            $result = (new AIQuizGenerator)->generate(
                $topic ?? new Topic(['name' => $sessionModel->topic_label, 'slug' => strtolower($sessionModel->topic_label), 'base_difficulty' => $difficulty]),
                $difficulty,
                5,
                null,
            );

            $questions = $result['questions'] ?? [];
            $error = $result['error'] ?? null;

            if (! empty($questions)) {
                $request->session()->put($sessionKey, $questions);
            }
        }

        if (empty($questions) && ! $error) {
            $error = 'We couldn\'t generate quiz questions for this topic. The AI service may be temporarily unavailable. Please try again.';
        }

        return Inertia::render('Quiz/Show', [
            'session' => [
                'id' => $sessionModel->id,
                'topic' => $sessionModel->topic_label,
                'difficulty' => $difficulty,
                'isGenerated' => ! empty($questions) && $this->isGeneratedSet($questions),
            ],
            'questions' => $this->publicQuestions($questions),
            'error' => $error,
        ]);
    }

    public function generate(Request $request, int $session): Response|RedirectResponse
    {
        $sessionModel = LearningSession::where('user_id', $request->user()->id)
            ->findOrFail($session);

        $topic = $sessionModel->topic;

        $difficulty = $topic?->base_difficulty ?? 0.5;

        $progress = UserTopicProgress::firstOrNew([
            'user_id' => $request->user()->id,
            'topic_id' => $topic?->id,
        ]);

        if ($progress->exists && $progress->difficulty > 0) {
            $difficulty = $progress->difficulty;
        }

        $result = (new AIQuizGenerator)->generate(
            $topic ?? new Topic(['name' => $sessionModel->topic_label, 'slug' => strtolower($sessionModel->topic_label), 'base_difficulty' => $difficulty]),
            $difficulty,
            5,
            null,
        );

        $questions = $result['questions'] ?? [];
        $error = $result['error'] ?? null;

        if (empty($questions)) {
            $request->session()->put('quiz_questions:'.$session.':'.$request->user()->id, []);

            return Inertia::render('Quiz/Show', [
                'session' => [
                    'id' => $sessionModel->id,
                    'topic' => $sessionModel->topic_label,
                    'difficulty' => $difficulty,
                    'isGenerated' => false,
                ],
                'questions' => [],
                'error' => $error ?? 'We couldn\'t generate adaptive quiz questions. The AI service may be temporarily unavailable. Please try again.',
            ]);
        }

        $sessionKey = 'quiz_questions:'.$session.':'.$request->user()->id;
        $request->session()->put($sessionKey, $questions);

        return redirect()->route('quiz.show', ['session' => $session]);
    }

    public function submit(Request $request, int $session): Response
    {
        $sessionModel = LearningSession::where('user_id', $request->user()->id)
            ->findOrFail($session);

        $sessionKey = 'quiz_questions:'.$session.':'.$request->user()->id;
        $questions = $request->session()->get($sessionKey, []);

        if (empty($questions)) {
            return Inertia::render('Quiz/Show', [
                'session' => [
                    'id' => $sessionModel->id,
                    'topic' => $sessionModel->topic_label,
                    'difficulty' => 0.5,
                    'isGenerated' => false,
                ],
                'questions' => [],
                'error' => 'This quiz has expired or was not generated correctly. Please go back and generate a new quiz.',
                'submitted' => false,
            ]);
        }

        $request->validate([
            'answers' => ['required', 'array', 'size:'.count($questions)],
            'answers.*' => ['nullable', 'max:1000'],
        ]);

        $answers = collect($request->input('answers', []))->map(function ($value, $index) use ($questions) {
            if ($questions[$index]['type'] === 'short_answer') {
                $trimmed = is_string($value) ? trim($value) : '';
                if ($trimmed === '') {
                    throw ValidationException::withMessages([
                        "answers.$index" => 'Please provide an answer before submitting.',
                    ]);
                }

                return $trimmed;
            }

            if (is_numeric($value)) {
                return (string) $value;
            }

            return $value;
        })->all();

        $score = 0;
        $results = [];
        $interactions = [];
        $now = now();
        $grader = new AnswerGrader;

        foreach ($questions as $i => $q) {
            $userAnswer = $answers[$i] ?? null;
            $isCorrect = false;

            if ($q['type'] === 'short_answer') {
                $expected = trim((string) ($q['correctAnswer'] ?? ''));
                $given = trim((string) $userAnswer);

                if ($expected !== '' && $given !== '') {
                    $isCorrect = $grader->grade($q['question'], $given, $expected);
                }
            } else {
                $answerIndex = (int) ($q['answerIndex'] ?? 0);
                $picked = is_numeric($userAnswer) ? (int) $userAnswer : -1;

                if ($picked === $answerIndex) {
                    $isCorrect = true;
                }
            }

            if ($isCorrect) {
                $score++;
            }

            $results[] = [
                'questionIndex' => $i,
                'isCorrect' => $isCorrect,
                'userAnswer' => $userAnswer,
                'correctAnswer' => $q['type'] === 'short_answer'
                    ? $q['correctAnswer']
                    : $q['options'][$q['answerIndex']],
                'explanation' => $q['explanation'],
            ];

            $interactions[] = [
                'learning_session_id' => $sessionModel->id,
                'type' => 'quiz_answer',
                'content' => [
                    'question' => $q['question'],
                    'type' => $q['type'],
                    'correctAnswer' => $q['answerIndex'] ?? ($q['correctAnswer'] ?? null),
                ],
                'user_response' => [
                    'answer' => $userAnswer,
                    'is_correct' => $isCorrect,
                ],
                'is_correct' => $isCorrect,
                'occurred_at' => $now,
            ];
        }

        $total = count($questions);

        $sessionModel->score = $score;
        $sessionModel->total_questions = $total;
        $sessionModel->end_time = $now;
        $sessionModel->save();

        foreach ($interactions as $interaction) {
            $sessionModel->interactions()->create($interaction);
        }

        $topic = $sessionModel->topic;

        if (! $topic && $sessionModel->topic_label) {
            $topic = Topic::firstOrCreate(
                ['slug' => str($sessionModel->topic_label)->slug()->limit(120)->value()],
                ['name' => $sessionModel->topic_label, 'base_difficulty' => $sessionModel->difficulty ?? 0.5],
            );
            $sessionModel->topic_id = $topic->id;
            $sessionModel->save();
        }

        if ($topic) {
            $estimator = new DifficultyEstimator;
            $estimator->updateDifficulty($request->user(), $topic);

            $progress = UserTopicProgress::firstOrNew([
                'user_id' => $request->user()->id,
                'topic_id' => $topic->id,
            ]);

            $progress->attempts += 1;
            $progress->correct_count += $score;
            $progress->accuracy = $progress->attempts > 0 ? $progress->correct_count / ($progress->attempts * $total) : 0.0;

            if ($score === $total) {
                $progress->current_streak += 1;
            } else {
                $progress->current_streak = 0;
            }

            $progress->last_attempted_at = $now;
            $progress->save();

            ReviewItem::updateOrCreate(
                ['user_id' => $request->user()->id, 'topic_id' => $topic->id],
                [
                    'ease_factor' => ReviewScheduler::DEFAULT_EASE_FACTOR,
                    'interval_days' => 0,
                    'repetitions' => 0,
                    'lapses' => 0,
                    'due_at' => $now,
                    'needs_relearning' => false,
                ],
            );
        }

        $request->session()->forget($sessionKey);

        return Inertia::render('Quiz/Show', [
            'session' => [
                'id' => $sessionModel->id,
                'topic' => $sessionModel->topic_label,
                'difficulty' => $topic?->base_difficulty ?? 0.5,
                'isGenerated' => ! empty($questions) && $this->isGeneratedSet($questions),
            ],
            'questions' => $this->publicQuestions($questions),
            'submitted' => true,
            'score' => $score,
            'total' => $total,
            'results' => $results,
        ]);
    }

    /**
     * @param  array<int, array<string, mixed>>  $questions
     */
    private function isGeneratedSet(array $questions): bool
    {
        if (empty($questions)) {
            return false;
        }

        return collect($questions)->contains(fn ($q) => $q['type'] === 'short_answer');
    }

    /** @param array<int, array<string, mixed>> $questions */
    private function publicQuestions(array $questions): array
    {
        return collect($questions)->map(fn (array $question) => collect($question)
            ->except(['answerIndex', 'correctAnswer'])
            ->all())
            ->all();
    }
}

<?php

namespace App\Services;

use App\Ai\Agents\QuizGeneratorAgent;
use App\Models\Topic;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Throwable;

class AIQuizGenerator
{
    private const MODEL_FAILOVER = [
        'inclusionai/ling-3.0-flash-fin:free',
        'dots-studio/dots-3-note-preview:free',
        'liquid/lfm-2.5-2.6b:free',
        'cohere/north-mini-code:free',
    ];

    private const PROVIDER = 'openrouter';

    private const TIMEOUT_SECONDS = 8;

    private const CACHE_TTL_SECONDS = 60 * 60 * 24 * 7;

    /**
     * Generate adaptive quiz questions.
     *
     * @return array{questions: array<int, array<string, mixed>>, count: int, model: string, cached: bool, error: ?string}
     */
    public function generate(Topic $topic, float $difficulty, int $count = 5, ?array $styleVector = null): array
    {
        $count = $this->adaptiveCount($topic, $difficulty, $styleVector);
        $count = max(3, min(7, $count));
        $difficulty = max(0.1, min(0.95, $difficulty));
        $cacheKey = $this->cacheKey($topic, $difficulty, $count);
        $circuit = new CircuitBreaker;

        if ($cached = Cache::get($cacheKey)) {
            return [
                'questions' => $cached,
                'count' => count($cached),
                'model' => 'cache',
                'cached' => true,
                'error' => null,
            ];
        }

        if ($circuit->isOpen()) {
            return [
                'questions' => [],
                'count' => 0,
                'model' => 'circuit-open',
                'cached' => false,
                'error' => 'AI service is temporarily unavailable due to repeated failures. Please try again later.',
            ];
        }

        $result = $this->attemptGeneration($topic, $difficulty, $count, $styleVector);

        if (! empty($result['questions'])) {
            Cache::put($cacheKey, $result['questions'], self::CACHE_TTL_SECONDS);

            return $result;
        }

        if ($cached = Cache::get($cacheKey)) {
            return [
                'questions' => $cached,
                'count' => count($cached),
                'model' => 'cache',
                'cached' => true,
                'error' => null,
            ];
        }

        return [
            'questions' => [],
            'count' => 0,
            'model' => 'none',
            'cached' => false,
            'error' => $result['error'] ?? 'All models failed to respond.',
        ];
    }

    private function adaptiveCount(Topic $topic, float $difficulty, ?array $styleVector): int
    {
        $base = 5;

        if ($difficulty < 0.3) {
            $base -= 1;
        } elseif ($difficulty > 0.75) {
            $base += 1;
        }

        if ($styleVector !== null && count($styleVector) === 4) {
            $readingWeight = $styleVector[2];
            $kinestheticWeight = $styleVector[3];

            if ($readingWeight > 0.6 || $kinestheticWeight > 0.6) {
                $base = min(7, $base + 1);
            } elseif ($styleVector[0] > 0.6 || $styleVector[1] > 0.6) {
                $base = max(3, $base - 1);
            }
        }

        return (int) $base;
    }

    /**
     * @return array{questions: array<int, array<string, mixed>>, error: ?string}
     */
    private function attemptGeneration(Topic $topic, float $difficulty, int $count, ?array $styleVector): array
    {
        $lastError = null;
        $agent = new QuizGeneratorAgent($topic->name, $difficulty, $count, $styleVector);
        $circuit = new CircuitBreaker;

        foreach (self::MODEL_FAILOVER as $model) {
            try {
                $response = $agent->prompt(
                    "Generate {$count} questions about {$topic->name} at difficulty ".(int) round($difficulty * 100).'%.',
                    provider: self::PROVIDER,
                    model: $model,
                    timeout: self::TIMEOUT_SECONDS,
                );

                $text = trim((string) $response->text);
                $questions = $this->parseJsonArray($text);

                if ($questions === null) {
                    $lastError = "Model {$model} returned non-JSON-array content.";
                    Log::warning('AIQuizGenerator: non-JSON response', [
                        'model' => $model,
                        'topic' => $topic->name,
                        'raw' => substr($text, 0, 500),
                    ]);

                    $circuit->recordFailure(self::PROVIDER, $lastError);

                    continue;
                }

                $normalized = $this->normalize($questions, $count);

                if (! empty($normalized)) {
                    $circuit->recordSuccess();

                    return [
                        'questions' => $normalized,
                        'error' => null,
                    ];
                }
            } catch (Throwable $e) {
                $lastError = $e->getMessage();
                Log::warning('AIQuizGenerator: model failed', [
                    'model' => $model,
                    'topic' => $topic->name,
                    'error' => $lastError,
                ]);

                $circuit->recordFailure(self::PROVIDER, $lastError);
            }
        }

        return [
            'questions' => [],
            'error' => $lastError ?? 'All models failed to respond.',
        ];
    }

    /**
     * @return array<int, array<string, mixed>>|null
     */
    private function parseJsonArray(string $text): ?array
    {
        if ($text === '') {
            return null;
        }

        if (preg_match('/\[.*\]/s', $text, $m)) {
            $text = $m[0];
        }

        $decoded = json_decode($text, true);

        if (! is_array($decoded)) {
            return null;
        }

        return $decoded;
    }

    /**
     * @param  array<int, mixed>  $questions
     * @return array<int, array<string, mixed>>
     */
    private function normalize(array $questions, int $count): array
    {
        $normalized = [];
        $seen = [];

        foreach ($questions as $q) {
            if (! is_array($q)) {
                continue;
            }

            $question = trim((string) ($q['question'] ?? ''));
            if ($question === '') {
                continue;
            }

            $type = in_array($q['type'] ?? '', ['multiple_choice', 'true_false', 'short_answer'], true)
                ? $q['type']
                : 'multiple_choice';

            $item = [
                'question' => $question,
                'type' => $type,
                'hint' => (string) ($q['hint'] ?? 'Review the material and try again.'),
                'explanation' => (string) ($q['explanation'] ?? ''),
            ];

            if ($type === 'short_answer') {
                $item['correctAnswer'] = trim((string) ($q['correctAnswer'] ?? ''));
                if ($item['correctAnswer'] === '') {
                    continue;
                }
            } else {
                $options = array_values(array_filter(array_map(
                    fn ($v) => is_string($v) ? trim($v) : null,
                    (array) ($q['options'] ?? []),
                )));

                if ($type === 'true_false') {
                    $options = array_values(array_filter($options, fn ($o) => $o === 'True' || $o === 'False'));
                    if (count($options) !== 2) {
                        $options = ['True', 'False'];
                    }
                }

                if (count($options) < 2) {
                    continue;
                }

                $answerIndex = (int) ($q['answerIndex'] ?? 0);
                if ($answerIndex < 0 || $answerIndex >= count($options)) {
                    $answerIndex = 0;
                }

                $item['options'] = $options;
                $item['answerIndex'] = $answerIndex;
            }

            $lower = mb_strtolower($question);
            if (isset($seen[$lower])) {
                continue;
            }
            $seen[$lower] = true;

            $normalized[] = $item;
        }

        return array_slice($normalized, 0, max(3, $count));
    }

    private function cacheKey(Topic $topic, float $difficulty, int $count): string
    {
        return 'quiz:'.md5($topic->slug.':'.$difficulty.':'.$count);
    }
}

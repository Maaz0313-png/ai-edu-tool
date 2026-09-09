<?php

namespace App\Services;

use App\Ai\Agents\AnswerGraderAgent;
use Illuminate\Support\Facades\Log;
use Throwable;

class AnswerGrader
{
    private const MODEL_FAILOVER = [
        'inclusionai/ling-3.0-flash-fin:free',
        'dots-studio/dots-3-note-preview:free',
        'liquid/lfm-2.5-2.6b:free',
        'cohere/north-mini-code:free',
    ];

    private const PROVIDER = 'openrouter';

    private const TIMEOUT_SECONDS = 5;

    public function grade(string $question, string $userAnswer, string $expectedAnswer): bool
    {
        $userAnswer = trim($userAnswer);
        $expectedAnswer = trim($expectedAnswer);

        if ($userAnswer === '' || $expectedAnswer === '') {
            return false;
        }

        $agent = new AnswerGraderAgent($question, $userAnswer, $expectedAnswer);

        foreach (self::MODEL_FAILOVER as $model) {
            try {
                $response = $agent->prompt(
                    'Grade this answer.',
                    provider: self::PROVIDER,
                    model: $model,
                    timeout: self::TIMEOUT_SECONDS,
                );

                $text = trim((string) $response->text);
                $data = $this->parseJson($text);

                if ($data === null || ! isset($data['correct'])) {
                    continue;
                }

                return (bool) $data['correct'];
            } catch (Throwable $e) {
                Log::warning('AnswerGrader: model failed', [
                    'model' => $model,
                    'question' => $question,
                    'answer' => $userAnswer,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        return false;
    }

    private function parseJson(string $text): ?array
    {
        if ($text === '') {
            return null;
        }

        if (preg_match('/\{.*\}/s', $text, $m)) {
            $text = $m[0];
        }

        $decoded = json_decode($text, true);

        if (! is_array($decoded)) {
            return null;
        }

        return $decoded;
    }
}

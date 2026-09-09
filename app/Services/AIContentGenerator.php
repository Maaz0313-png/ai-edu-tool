<?php

namespace App\Services;

use App\Ai\Agents\ContentGeneratorAgent;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Throwable;

class AIContentGenerator
{
    /** Primary + failover free models (verified against OpenRouter 2026-09-08). */
    private const MODEL_FAILOVER = [
        'inclusionai/ling-3.0-flash-fin:free',
        'dots-studio/dots-3-note-preview:free',
        'liquid/lfm-2.5-2.6b:free',
        'cohere/north-mini-code:free',
    ];

        private const PROVIDER = 'openrouter';

    private const TIMEOUT_SECONDS = 8;

    /** Cache content per (topic, model) for 7 days. */
    private const CACHE_TTL_SECONDS = 60 * 60 * 24 * 7;

    /**
     * Generate structured learning content for a topic.
     *
     * @param  bool  $force  Bypass cache and force fresh generation.
     * @return array{
     *   topic: string,
     *   data: array<string, mixed>,
     *   model: string,
     *   cached: bool,
     *   error: ?string
     * }
     */
    public function generate(string $topic, ?array $styleVector = null, string $dominantStyle = 'balanced', bool $force = false): array
    {
        $topic = trim($topic);
        $cacheKey = 'aicontent:'.md5(strtolower($topic).':'.$dominantStyle);
        $circuit = new CircuitBreaker;

        if (! $force && $cached = Cache::get($cacheKey)) {
            return [
                'topic' => $topic,
                'data' => $cached['data'],
                'model' => $cached['model'],
                'cached' => true,
                'error' => null,
            ];
        }

        if ($circuit->isOpen()) {
            return [
                'topic' => $topic,
                'data' => $this->fallback($topic),
                'model' => 'circuit-open',
                'cached' => false,
                'error' => 'AI service is temporarily unavailable due to repeated failures. Please try again later.',
            ];
        }

        $prompt = "Topic to teach: \"{$topic}\".\nReturn the JSON lesson now.";

        $lastError = null;
        $agent = new ContentGeneratorAgent(null);

        foreach (self::MODEL_FAILOVER as $model) {
            try {
                $response = $agent->prompt(
                    $prompt,
                    provider: self::PROVIDER,
                    model: $model,
                    timeout: self::TIMEOUT_SECONDS,
                );

                $text = trim((string) $response->text);
                $data = $this->parseJson($text);

                if ($data === null) {
                    $lastError = "Model {$model} returned non-JSON content.";
                    Log::warning('AIContentGenerator: non-JSON response', [
                        'model' => $model,
                        'topic' => $topic,
                        'raw' => substr($text, 0, 500),
                    ]);

                    $circuit->recordFailure(self::PROVIDER, $lastError);

                    continue;
                }

                $normalized = $this->normalize($data, $topic);

                Cache::put($cacheKey, [
                    'data' => $normalized,
                    'model' => $model,
                ], self::CACHE_TTL_SECONDS);

                $circuit->recordSuccess();

                return [
                    'topic' => $topic,
                    'data' => $normalized,
                    'model' => $model,
                    'cached' => false,
                    'error' => null,
                ];
            } catch (Throwable $e) {
                $lastError = $e->getMessage();
                Log::warning('AIContentGenerator: model failed', [
                    'model' => $model,
                    'topic' => $topic,
                    'error' => $lastError,
                ]);

                $circuit->recordFailure(self::PROVIDER, $lastError);
            }
        }

        return [
            'topic' => $topic,
            'data' => $this->fallback($topic),
            'model' => 'fallback',
            'cached' => false,
            'error' => $lastError ?? 'All models failed to respond.',
        ];
    }

    /** @return array<string,mixed>|null */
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

    /** @param  array<string,mixed>  $data */
    private function normalize(array $data, string $topic): array
    {
        $title = (string) ($data['title'] ?? "An introduction to {$topic}");
        $summary = (string) ($data['summary'] ?? "A short overview of {$topic}.");
        $keyPoints = array_values(array_filter(array_map(
            fn ($v) => is_string($v) ? trim($v) : null,
            (array) ($data['keyPoints'] ?? [])
        )));
        if (empty($keyPoints)) {
            $keyPoints = ["What {$topic} is", 'Why it matters'];
        }
        $keyPoints = array_slice($keyPoints, 0, 5);

        $explanation = (string) ($data['explanation'] ?? '');
        if (strlen($explanation) > 4000) {
            $explanation = substr($explanation, 0, 4000)."\n\n…";
        }

        $examples = [];
        foreach ((array) ($data['examples'] ?? []) as $ex) {
            if (! is_array($ex)) {
                continue;
            }
            $label = (string) ($ex['label'] ?? '');
            $body = (string) ($ex['body'] ?? '');
            if ($label === '' && $body === '') {
                continue;
            }
            $examples[] = ['label' => $label, 'body' => $body];
        }
        if (empty($examples)) {
            $examples = [];
        }

        return [
            'title' => mb_substr($title, 0, 200),
            'summary' => mb_substr($summary, 0, 600),
            'keyPoints' => $keyPoints,
            'explanation' => $explanation,
            'examples' => $examples,
        ];
    }

    private function fallback(string $topic): array
    {
        return [
            'title' => "An introduction to {$topic}",
            'summary' => "We had trouble reaching the AI tutor just now. Here's what you can do right now.",
            'keyPoints' => [
                "We couldn't get a fresh response from any of our free models.",
                'Press "Regenerate" below to try again.',
                'If this keeps happening, the gateway may be rate-limited.',
            ],
            'explanation' => 'Our content generator routes prompts through OpenRouter to several free open-source LLMs. Every model is rate-limited and occasionally returns an empty response. This page shows a safe placeholder so you can retry without losing your place.',
            'examples' => [],
        ];
    }
}

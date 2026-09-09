<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

class CircuitBreaker
{
    private const KEY = 'ai:circuit:breaker';

    private const FAILURE_THRESHOLD = 5;

    private const RESET_SECONDS = 60;

    public function isOpen(): bool
    {
        return (bool) Cache::get(self::KEY.':open', false);
    }

    public function recordSuccess(): void
    {
        Cache::forget(self::KEY.':failures');
        Cache::forget(self::KEY.':open');
    }

    public function recordFailure(string $provider, string $error): void
    {
        $key = self::KEY.':failures';
        $failures = (int) Cache::get($key, 0) + 1;
        Cache::put($key, $failures, self::RESET_SECONDS);

        Log::warning('AI circuit breaker failure', [
            'provider' => $provider,
            'error' => $error,
            'failures' => $failures,
        ]);

        if ($failures >= self::FAILURE_THRESHOLD) {
            Cache::put(self::KEY.':open', true, self::RESET_SECONDS);
            Log::warning('AI circuit breaker opened', ['provider' => $provider]);
        }
    }

    public function getStatus(): array
    {
        return [
            'open' => $this->isOpen(),
            'failures' => (int) Cache::get(self::KEY.':failures', 0),
        ];
    }
}

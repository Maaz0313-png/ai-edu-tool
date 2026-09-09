<?php

namespace App\Services;

class SignalExtractor
{
    /** @param  array<string, mixed>  $raw */
    public function extract(array $raw): array
    {
        $signals = array_values(array_filter($raw, static fn ($s) => is_array($s) && isset($s['type']), ARRAY_FILTER_USE_BOTH));

        $signals = $this->filterOutliers($signals);
        $signals = $this->filterEngagement($signals);

        if ($this->detectSpam($raw)) {
            return [];
        }

        return $signals;
    }

    /** @param  array<int, array{type: string, value: mixed}>  $signals */
    private function filterOutliers(array $signals): array
    {
        return array_filter($signals, function ($s) {
            if ($s['type'] === 'responseTimeMs') {
                return (int) ($s['value'] ?? 0) !== 0;
            }

            return true;
        });
    }

    /** @param  array<int, array{type: string, value: mixed}>  $signals */
    private function filterEngagement(array $signals): array
    {
        return array_filter($signals, function ($s) {
            if ($s['type'] === 'contentDwellTime') {
                return (int) ($s['value'] ?? 0) >= 2000;
            }

            return true;
        });
    }

    /** @param  array<string, mixed>  $raw */
    private function detectSpam(array $raw): bool
    {
        if (! isset($raw['clickRatePerSec'])) {
            return false;
        }

        return (float) $raw['clickRatePerSec'] > 5.0;
    }
}

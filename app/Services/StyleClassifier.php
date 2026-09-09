<?php

namespace App\Services;

use App\Models\LearningSession;

class StyleClassifier
{
    public function classify(LearningSession $session): array
    {
        $interactions = $session->interactions()
            ->get(['type', 'content', 'response_time_ms', 'occurred_at']);

        if ($interactions->isEmpty()) {
            return $this->defaultVector();
        }

        $scores = [
            'visual' => 0.0,
            'auditory' => 0.0,
            'reading' => 0.0,
            'kinesthetic' => 0.0,
        ];

        $count = $interactions->count();
        $dwellMs = 0;
        $scrollCount = 0;
        $retryCount = 0;
        $responseTimes = [];
        $formatSwitches = 0;
        $hintRequests = 0;

        foreach ($interactions as $interaction) {
            $type = (string) $interaction->type;
            $value = (int) ($interaction->content ?? 0);

            switch ($type) {
                case 'contentDwellTime':
                    $dwellMs += $value;
                    if ($value > 3000) {
                        $scores['reading'] += 1.5;
                        $scores['visual'] += 0.5;
                    }
                    break;
                case 'scrollEvents':
                    $scrollCount += $value;
                    if ($value >= 5) {
                        $scores['reading'] += 1.2;
                    } elseif ($value <= 2) {
                        $scores['visual'] += 0.8;
                    }
                    break;
                case 'retryCount':
                    $retryCount += $value;
                    $scores['kinesthetic'] += $value * 1.5;
                    break;
                case 'responseTimeMs':
                    if ($interaction->response_time_ms !== null) {
                        $responseTimes[] = (int) $interaction->response_time_ms;
                    }
                    if ($value > 30000) {
                        $scores['reading'] += 0.8;
                        $scores['visual'] += 0.4;
                    } elseif ($value < 5000 && $value > 0) {
                        $scores['kinesthetic'] += 0.6;
                    }
                    break;
                case 'formatSwitches':
                    $formatSwitches += $value;
                    if ($value >= 3) {
                        $scores['kinesthetic'] += 0.7;
                        $scores['visual'] += 0.3;
                    }
                    break;
                case 'hintRequested':
                    $hintRequests += $value;
                    $scores['reading'] += 0.5;
                    break;
            }
        }

        if ($dwellMs > 0 && $scrollCount > 0) {
            $scrollSpeed = $scrollCount / max(1, $dwellMs / 1000);
            if ($scrollSpeed < 0.5) {
                $scores['visual'] += 1.0;
            } elseif ($scrollSpeed > 2.0) {
                $scores['reading'] += 1.2;
            }
        }

        if (! empty($responseTimes)) {
            $avgResponseTime = array_sum($responseTimes) / count($responseTimes);
            if ($avgResponseTime > 20000) {
                $scores['reading'] += 0.6;
            } elseif ($avgResponseTime < 8000 && $avgResponseTime > 0) {
                $scores['kinesthetic'] += 0.4;
            }
        }

        if ($retryCount >= 3) {
            $scores['kinesthetic'] += 1.2;
        }

        if ($hintRequests >= 2) {
            $scores['reading'] += 0.8;
        }

        $total = array_sum($scores);
        if ($total === 0.0) {
            return $this->defaultVector();
        }

        $vector = [
            round(($scores['visual'] / $total) * 100) / 100,
            round(($scores['auditory'] / $total) * 100) / 100,
            round(($scores['reading'] / $total) * 100) / 100,
            round(($scores['kinesthetic'] / $total) * 100) / 100,
        ];

        $sum = array_sum($vector);
        if ($sum > 0) {
            $vector = array_map(static fn ($v) => $v / $sum, $vector);
        }

        $max = max($vector);
        $min = min($vector);
        $confidence = min(1.0, 0.3 + ($count * 0.08));

        if ($confidence < 0.4) {
            $dominant = 'mixed';
            $vector = [0.25, 0.25, 0.25, 0.25];
        } elseif (($max - $min) < 0.15) {
            $dominant = 'balanced';
        } else {
            $dominant = match (array_search($max, $vector, true)) {
                0 => 'visual',
                1 => 'auditory',
                2 => 'reading',
                3 => 'kinesthetic',
                default => 'mixed',
            };
        }

        return [
            'vector' => $vector,
            'confidence' => round($confidence, 2),
            'dominant' => $dominant,
        ];
    }

    public function shouldReclassify(LearningSession $session): bool
    {
        $count = $session->interactions()->count();

        return $count === 1 || ($count > 0 && $count % 5 === 0);
    }

    /** @return array{vector: array{0: float, 1: float, 2: float, 3: float}, confidence: float, dominant: string} */
    private function defaultVector(): array
    {
        return [
            'vector' => [0.25, 0.25, 0.25, 0.25],
            'confidence' => 0.0,
            'dominant' => 'mixed',
        ];
    }
}

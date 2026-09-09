<?php

namespace App\Services;

use App\Models\ReviewItem;
use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class ReviewScheduler
{
    private const MAX_DAILY_ITEMS = 15;

    private const EASE_FACTOR_MIN = 1.3;

    private const EASE_FACTOR_MAX = 5.0;

    public const DEFAULT_EASE_FACTOR = 2.5;

    private const INTERVAL_MAX_DAYS = 365;

    public function __construct(private User $user) {}

    public function getDueItems(int $limit = self::MAX_DAILY_ITEMS): array
    {
        $cacheKey = 'review:due:'.$this->user->id;
        $cacheTtl = 60 * 60;

        return Cache::remember($cacheKey, $cacheTtl, function () use ($limit) {
            $items = ReviewItem::with('topic:id,name')
                ->where('user_id', $this->user->id)
                ->where('due_at', '<=', now())
                ->where('needs_relearning', false)
                ->orderBy('due_at')
                ->limit($limit)
                ->get();

            return $items->map(fn (ReviewItem $item) => [
                'id' => $item->id,
                'topic' => $item->topic->name ?? 'Unknown topic',
                'ease_factor' => $item->ease_factor,
                'interval_days' => $item->interval_days,
                'repetitions' => $item->repetitions,
                'lapses' => $item->lapses,
                'due_at' => $item->due_at?->toIso8601String(),
                'last_reviewed_at' => $item->last_reviewed_at?->toIso8601String(),
                'needs_relearning' => $item->needs_relearning,
            ])->all();
        });
    }

    public function markReviewed(int $reviewItemId, bool $correct): void
    {
        $item = ReviewItem::where('user_id', $this->user->id)
            ->findOrFail($reviewItemId);

        DB::transaction(function () use ($item, $correct) {
            if ($correct) {
                $this->scheduleNext($item);
            } else {
                $this->handleIncorrect($item);
            }

            $item->last_reviewed_at = now();
            $item->save();

            Cache::forget('review:due:'.$this->user->id);
        });
    }

    private function scheduleNext(ReviewItem $item): void
    {
        $item->repetitions += 1;
        $item->lapses = 0;

        $item->ease_factor = max(
            self::EASE_FACTOR_MIN,
            min(self::EASE_FACTOR_MAX, $item->ease_factor + 0.1)
        );

        $item->interval_days = match (true) {
            $item->repetitions === 1 => 1,
            $item->repetitions === 2 => 6,
            default => min(self::INTERVAL_MAX_DAYS, (int) ceil($item->interval_days * $item->ease_factor)),
        };

        $item->due_at = now()->addDays($item->interval_days);
    }

    private function handleIncorrect(ReviewItem $item): void
    {
        $item->lapses += 1;
        $item->repetitions = 0;
        $item->interval_days = 1;
        $item->due_at = now()->addMinutes(10);

        if ($item->lapses >= 3) {
            $item->needs_relearning = true;
            $item->ease_factor = self::DEFAULT_EASE_FACTOR;
        }
    }

    public function getBacklogCount(): int
    {
        return ReviewItem::where('user_id', $this->user->id)
            ->where('due_at', '<', now())
            ->count();
    }

    public function hasBacklog(): bool
    {
        return $this->getBacklogCount() > 0;
    }

    public function getStats(): array
    {
        $userId = $this->user->id;

        $dueToday = ReviewItem::where('user_id', $userId)
            ->where('due_at', '<=', now())
            ->where('needs_relearning', false)
            ->count();

        $needsRelearning = ReviewItem::where('user_id', $userId)
            ->where('needs_relearning', true)
            ->count();

        $total = ReviewItem::where('user_id', $userId)->count();

        return [
            'due_today' => min($dueToday, self::MAX_DAILY_ITEMS),
            'needs_relearning' => $needsRelearning,
            'total' => $total,
            'backlog' => max(0, $dueToday - self::MAX_DAILY_ITEMS),
        ];
    }
}

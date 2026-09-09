<?php

namespace App\Services;

use App\Models\LearningSession;
use App\Models\Topic;
use App\Models\User;
use App\Models\UserTopicProgress;
use Illuminate\Support\Facades\Cache;

class TopicRecommender
{
    private const CACHE_TTL = 60 * 60;

    public function __construct(private User $user) {}

    public function recommended(int $limit = 5): array
    {
        $cacheKey = 'topics:recommended:'.$this->user->id;

        return Cache::remember($cacheKey, self::CACHE_TTL, function () use ($limit) {
            $weakAreas = $this->weakAreas($limit);
            $dueForReview = $this->dueForReview($limit);
            $newTopics = $this->newTopics($limit);

            $topics = [];
            $seen = [];

            foreach (array_merge($weakAreas, $dueForReview, $newTopics) as $topic) {
                $key = strtolower($topic['name']);
                if (isset($seen[$key])) {
                    continue;
                }
                $seen[$key] = true;
                $topics[] = $topic;

                if (count($topics) >= $limit) {
                    break;
                }
            }

            if (count($topics) < $limit) {
                $fallbacks = $this->fallbackTopics($limit - count($topics));
                foreach ($fallbacks as $topic) {
                    $key = strtolower($topic['name']);
                    if (! isset($seen[$key])) {
                        $topics[] = $topic;
                        $seen[$key] = true;
                    }
                }
            }

            return array_slice($topics, 0, $limit);
        });
    }

    private function weakAreas(int $limit): array
    {
        $topics = UserTopicProgress::where('user_id', $this->user->id)
            ->where('accuracy', '<', 0.6)
            ->where('attempts', '>=', 1)
            ->orderBy('accuracy')
            ->limit($limit)
            ->get();

        return $topics->map(fn (UserTopicProgress $p) => [
            'name' => $p->topic->name ?? 'Unknown',
            'reason' => 'needs_practice',
            'accuracy' => $p->accuracy,
            'difficulty' => $p->difficulty,
        ])->all();
    }

    private function dueForReview(int $limit): array
    {
        $scheduler = new ReviewScheduler($this->user);
        $items = $scheduler->getDueItems($limit);

        return array_map(fn (array $item) => [
            'name' => $item['topic'],
            'reason' => 'review_due',
            'due_at' => $item['due_at'] ?? null,
        ], $items);
    }

    private function newTopics(int $limit): array
    {
        $attemptedTopicIds = LearningSession::where('user_id', $this->user->id)
            ->distinct()
            ->pluck('topic_label');

        $allTopics = Topic::query()
            ->select('name', 'base_difficulty', 'category')
            ->distinct('name')
            ->get()
            ->filter(fn ($t) => ! in_array($t->name, $attemptedTopicIds->toArray()))
            ->take($limit);

        return $allTopics->map(fn ($t) => [
            'name' => $t->name,
            'reason' => 'new',
            'difficulty' => $t->base_difficulty,
            'category' => $t->category,
        ])->values()->all();
    }

    private function fallbackTopics(int $limit): array
    {
        $fallbacks = [
            'Photosynthesis',
            'Quadratic Equations',
            'The French Revolution',
            'Cell Mitosis',
            'The American Revolution',
        ];

        $attempted = LearningSession::where('user_id', $this->user->id)
            ->pluck('topic_label')
            ->toArray();

        $topics = [];
        foreach ($fallbacks as $name) {
            if (! in_array($name, $attempted)) {
                $topics[] = [
                    'name' => $name,
                    'reason' => 'suggested',
                ];
            }

            if (count($topics) >= $limit) {
                break;
            }
        }

        return $topics;
    }
}

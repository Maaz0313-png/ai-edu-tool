<?php

namespace App\Services;

use App\Models\Topic;
use App\Models\User;
use App\Models\UserTopicProgress;

class DifficultyEstimator
{
    /**
     * Re-calculate and store the user's difficulty for a topic.
     *
     * @return UserTopicProgress The updated progress record.
     */
    public function updateDifficulty(User $user, Topic $topic): UserTopicProgress
    {
        $sessions = $user->learningSessions()
            ->where('topic_id', $topic->id)
            ->whereNotNull('score')
            ->where('total_questions', '>', 0)
            ->latest('id')
            ->take(10)
            ->get();

        $dataPoints = $sessions->count();
        $baseDifficulty = (float) $topic->base_difficulty;

        $progress = UserTopicProgress::firstOrNew([
            'user_id' => $user->id,
            'topic_id' => $topic->id,
        ]);

        if ($dataPoints === 0) {
            $progress->difficulty = max(0.1, min(0.95, $baseDifficulty));
            $progress->save();

            return $progress;
        }

        // Weighted moving average for last 10 performances.
        // Reverse so the oldest of the recent 10 is first (weight 1).
        $sessions = $sessions->reverse()->values();

        $weightedSum = 0.0;
        $weightTotal = 0;

        foreach ($sessions as $index => $session) {
            $weight = $index + 1; // 1 to N, where N <= 10
            $performance = $session->score / $session->total_questions;
            $weightedSum += $performance * $weight;
            $weightTotal += $weight;
        }

        $performanceScore = $weightedSum / $weightTotal;

        // Use conservative adjustment for small sample size
        $adjustmentFactor = $dataPoints < 3 ? 0.1 : 0.3;

        $difficulty = $baseDifficulty + ($performanceScore - 0.5) * $adjustmentFactor;

        $progress->difficulty = max(0.1, min(0.95, $difficulty));
        $progress->last_attempted_at = now();
        $progress->save();

        return $progress;
    }
}

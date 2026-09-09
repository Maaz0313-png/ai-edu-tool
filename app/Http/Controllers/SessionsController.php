<?php

namespace App\Http\Controllers;

use App\Models\LearningSession;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SessionsController extends Controller
{
    public function index(Request $request): Response
    {
        $sessions = LearningSession::where('user_id', $request->user()->id)
            ->orderByDesc('start_time')
            ->limit(50)
            ->get(['id', 'topic_label', 'score', 'total_questions', 'start_time', 'end_time'])
            ->map(fn (LearningSession $s) => [
                'id' => $s->id,
                'topic' => $s->topic_label,
                'score' => $s->score,
                'total' => $s->total_questions,
                'startedAt' => optional($s->start_time)->toIso8601String(),
                'endedAt' => optional($s->end_time)->toIso8601String(),
                'completed' => $s->end_time !== null,
                'accuracy' => $s->total_questions ? round(($s->score ?? 0) / $s->total_questions, 2) : null,
            ]);

        $stats = [
            'total' => $sessions->count(),
            'completed' => $sessions->where('completed', true)->count(),
            'topicsCovered' => $sessions->pluck('topic')->unique()->count(),
        ];

        return Inertia::render('Sessions/Index', [
            'sessions' => $sessions,
            'stats' => $stats,
        ]);
    }

    public function destroy(Request $request, int $session): RedirectResponse
    {
        $sessionModel = LearningSession::where('user_id', $request->user()->id)
            ->findOrFail($session);

        $sessionModel->delete();

        $request->session()->flash('status', 'Session deleted successfully.');

        return redirect()->route('sessions.index');
    }

    public function summary(Request $request, int $session): Response
    {
        $sessionModel = LearningSession::where('user_id', $request->user()->id)
            ->with('interactions')
            ->findOrFail($session);

        $startedAt = $sessionModel->start_time;
        $endedAt = $sessionModel->end_time ?? now();
        $timeSpentSeconds = max(0, $endedAt->timestamp - $startedAt->timestamp);
        $timeSpentLabel = $this->formatDuration($timeSpentSeconds);

        $total = (int) ($sessionModel->total_questions ?? 0);
        $score = (int) ($sessionModel->score ?? 0);
        $accuracy = $total > 0 ? round($score / $total, 2) : null;

        $incorrectInteractions = $sessionModel->interactions
            ->where('type', 'quiz_answer')
            ->where('is_correct', false)
            ->values();

        $weakAreas = $incorrectInteractions
            ->map(fn ($interaction) => $interaction->content['question'] ?? 'Unknown question')
            ->unique()
            ->take(3)
            ->values()
            ->all();

        $suggestedTopics = collect([
            'Photosynthesis',
            'Quadratic Equations',
            'The French Revolution',
            'Cell Mitosis',
            'The American Revolution',
        ])->filter(fn ($topic) => strtolower($topic) !== strtolower($sessionModel->topic_label))
            ->values()
            ->all();

        $nextTopic = $suggestedTopics[array_rand($suggestedTopics)] ?? $suggestedTopics[0] ?? 'a new topic';

        return Inertia::render('Sessions/Summary', [
            'session' => [
                'id' => $sessionModel->id,
                'topic' => $sessionModel->topic_label,
                'startedAt' => $startedAt->toIso8601String(),
                'endedAt' => $endedAt->toIso8601String(),
                'timeSpentSeconds' => $timeSpentSeconds,
                'timeSpentLabel' => $timeSpentLabel,
                'score' => $score,
                'total' => $total,
                'accuracy' => $accuracy,
                'dominantStyle' => $sessionModel->dominant_style ?? 'balanced',
                'difficulty' => (float) $sessionModel->difficulty,
                'weakAreas' => $weakAreas,
                'nextTopic' => $nextTopic,
                'allCorrect' => $total > 0 && $score === $total,
                'allWrong' => $total > 0 && $score === 0,
                'tooShort' => $timeSpentSeconds < 30,
            ],
        ]);
    }

    private function formatDuration(int $seconds): string
    {
        if ($seconds < 60) {
            return $seconds.'s';
        }

        $minutes = intdiv($seconds, 60);
        $remainingSeconds = $seconds % 60;

        if ($minutes < 60) {
            return $remainingSeconds > 0 ? $minutes.'m '.$remainingSeconds.'s' : $minutes.'m';
        }

        $hours = intdiv($minutes, 60);
        $remainingMinutes = $minutes % 60;

        return $remainingMinutes > 0 ? $hours.'h '.$remainingMinutes.'m' : $hours.'h';
    }
}

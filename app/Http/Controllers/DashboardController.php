<?php

namespace App\Http\Controllers;

use App\Models\LearningSession;
use App\Models\UserTopicProgress;
use App\Services\TopicRecommender;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $userId = $request->user()->id;
        $sessions = LearningSession::where('user_id', $userId)->orderByDesc('start_time')->limit(50)
            ->get(['id', 'topic_label', 'score', 'total_questions', 'start_time', 'end_time']);
        $recent = $sessions->take(5)->map(fn (LearningSession $session) => [
            'id' => $session->id, 'topic' => $session->topic_label, 'score' => $session->score,
            'total' => $session->total_questions, 'startedAt' => $session->start_time?->toIso8601String(),
            'completed' => $session->end_time !== null,
            'accuracy' => $session->total_questions ? round(($session->score ?? 0) / $session->total_questions, 2) : null,
        ]);
        $accuracyByDay = $sessions->filter(fn (LearningSession $session) => $session->end_time !== null)
            ->groupBy(fn (LearningSession $session) => $session->start_time->format('Y-m-d'))
            ->map(fn ($daySessions) => [
                'date' => $daySessions->first()->start_time->format('Y-m-d'),
                'accuracy' => $daySessions->sum('total_questions') > 0 ? round($daySessions->sum('score') / $daySessions->sum('total_questions'), 2) : 0,
                'sessions' => $daySessions->count(),
            ])->values()->take(14)->all();
        $topicBreakdown = $sessions->groupBy('topic_label')->map(fn ($topicSessions) => [
            'topic' => $topicSessions->first()->topic_label, 'sessions' => $topicSessions->count(),
            'accuracy' => $topicSessions->sum('total_questions') > 0 ? round($topicSessions->sum('score') / $topicSessions->sum('total_questions'), 2) : 0,
        ])->values()->all();

        return Inertia::render('Dashboard', [
            'stats' => ['total' => $sessions->count(), 'completed' => $sessions->whereNotNull('end_time')->count(), 'topicsCovered' => $sessions->pluck('topic_label')->unique()->count(), 'streak' => 0, 'learningStyle' => 'Performance-based'],
            'recentSessions' => $recent, 'accuracyByDay' => $accuracyByDay, 'topicBreakdown' => $topicBreakdown,
            'topicProgress' => UserTopicProgress::where('user_id', $userId)->with('topic')->limit(5)->get()->map(fn (UserTopicProgress $progress) => ['topic' => $progress->topic->name ?? 'Unknown', 'difficulty' => $progress->difficulty, 'accuracy' => $progress->accuracy, 'attempts' => $progress->attempts, 'current_streak' => $progress->current_streak])->all(),
            'recommendedTopics' => (new TopicRecommender($request->user()))->recommended(3),
            'needsPrivacyConsent' => ! $request->user()->privacy_consent,
        ]);
    }

    public function storeOnboardingStep(Request $request): RedirectResponse
    {
        $request->user()->update(['onboarding_completed' => true]);

        return back();
    }

    public function acceptPrivacy(Request $request): RedirectResponse
    {
        $request->validate([
            'consent' => ['required', 'accepted'],
        ]);

        $request->user()->update([
            'privacy_consent' => true,
            'privacy_consented_at' => now(),
        ]);

        return back();
    }

    public function exportData(Request $request)
    {
        $user = $request->user();

        $data = [
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'created_at' => $user->created_at,
                'learning_style' => $user->learning_style,
                'dominant_style' => $user->dominant_style,
            ],
            'sessions' => $user->learningSessions()->get(['topic_label', 'difficulty', 'score', 'total_questions', 'start_time', 'end_time']),
            'progress' => $user->topicProgress()->with('topic')->get(),
            'review_items' => $user->reviewItems()->get(['topic_id', 'ease_factor', 'interval_days', 'repetitions', 'due_at', 'last_reviewed_at']),
            'interactions' => $user->learningSessions()->with('interactions')->get()->pluck('interactions')->flatten(),
        ];

        $user->update(['data_exported' => true]);

        return response()->json($data);
    }
}

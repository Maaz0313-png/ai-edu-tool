<?php

namespace App\Http\Controllers;

use App\Models\LearningSession;
use App\Services\AIContentGenerator;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class LearnController extends Controller
{
    public function show(Request $request, AIContentGenerator $generator, int $session): Response
    {
        $sessionModel = LearningSession::where('user_id', $request->user()->id)
            ->with('interactions')
            ->findOrFail($session);

        $topic = (string) $request->query('topic', $sessionModel->topic_label);
        $forceRegenerate = $request->boolean('regenerate');

        $cachedKey = 'session-content:'.$sessionModel->id;
        $cached = $forceRegenerate ? null : $request->session()->get($cachedKey);

        if ($cached === null) {
            $result = $generator->generate(
                $topic,
                null,
                'performance-based',
                $forceRegenerate,
            );
            $request->session()->put($cachedKey, $result);
            $cached = $result;
        }

        if ($sessionModel->start_time === null) {
            $sessionModel->start_time = now();
            $sessionModel->save();
        }

        return Inertia::render('Learn/Show', [
            'session' => [
                'id' => $sessionModel->id,
                'topic' => $topic,
                'difficulty' => (float) $sessionModel->difficulty,
            ],
            'content' => $cached['data'],
            'meta' => [
                'model' => $cached['model'],
                'cached' => $cached['cached'],
                'error' => $cached['error'],
            ],
        ]);
    }

    public function end(Request $request, int $session): RedirectResponse
    {
        $sessionModel = LearningSession::where('user_id', $request->user()->id)
            ->findOrFail($session);

        if ($sessionModel->end_time === null) {
            $sessionModel->end_time = now();
            $sessionModel->save();
        }

        $request->session()->forget('session-content:'.$sessionModel->id);

        return redirect()->route('dashboard');
    }

    public function regenerate(Request $request, AIContentGenerator $generator, int $session): RedirectResponse
    {
        $sessionModel = LearningSession::where('user_id', $request->user()->id)
            ->findOrFail($session);

        $cachedKey = 'session-content:'.$sessionModel->id;
        $request->session()->forget($cachedKey);

        return redirect()->route('learn.show', [
            'session' => $sessionModel->id,
            'topic' => $request->query('topic', $sessionModel->topic_label),
            'regenerate' => 1,
        ]);
    }
}

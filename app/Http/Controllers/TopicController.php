<?php

namespace App\Http\Controllers;

use App\Models\LearningSession;
use App\Models\Topic;
use App\Services\TopicRecommender;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TopicController extends Controller
{
    public function index(Request $request, TopicRecommender $recommender): Response
    {
        $suggestedTopics = $recommender->recommended(5);

        return Inertia::render('Topics/Index', [
            'suggestedTopics' => $suggestedTopics,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'topic' => ['required', 'string', 'min:2', 'max:120'],
        ]);

        $topicLabel = trim($data['topic']);
        $topic = Topic::firstOrCreate(
            ['slug' => str($topicLabel)->slug()->limit(120)->value()],
            ['name' => $topicLabel, 'base_difficulty' => 0.5],
        );

        $session = LearningSession::create([
            'user_id' => $request->user()->id,
            'topic_id' => $topic->id,
            'topic_label' => $topic->name,
            'difficulty' => 0.5,
            'start_time' => now(),
        ]);

        return redirect()->route('learn.show', [
            'session' => $session->id,
            'topic' => $topic->name,
        ]);
    }
}

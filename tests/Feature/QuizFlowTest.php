<?php

use App\Models\LearningSession;
use App\Models\Topic;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

it('keeps answer keys out of the learner quiz response', function () {
    $user = User::factory()->create();
    $topic = Topic::create(['name' => 'Fractions', 'slug' => 'fractions']);
    $session = LearningSession::create(['user_id' => $user->id, 'topic_id' => $topic->id, 'topic_label' => $topic->name]);

    $this->actingAs($user)->withSession([
        'quiz_questions:'.$session->id.':'.$user->id => [[
            'question' => 'What is one half?', 'type' => 'multiple_choice',
            'options' => ['1/2', '1/3'], 'answerIndex' => 0, 'hint' => 'Think of two equal parts.', 'explanation' => 'One of two equal parts is 1/2.',
        ]],
    ])->get(route('quiz.show', $session))
        ->assertOk()
        ->assertDontSee('answerIndex')
        ->assertDontSee('correctAnswer');
});

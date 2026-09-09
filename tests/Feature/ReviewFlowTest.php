<?php

use App\Models\ReviewItem;
use App\Models\Topic;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

it('reschedules a due review from the submitted response', function () {
    $user = User::factory()->create();
    $topic = Topic::create(['name' => 'Fractions', 'slug' => 'fractions']);
    $item = ReviewItem::create(['user_id' => $user->id, 'topic_id' => $topic->id, 'due_at' => now()]);

    $this->actingAs($user)->post(route('review.review', $item), ['correct' => true])->assertRedirect();

    expect($item->fresh()->repetitions)->toBe(1)
        ->and($item->fresh()->due_at->isFuture())->toBeTrue();
});

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserTopicProgress extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id', 'topic_id',
        'difficulty', 'attempts', 'correct_count', 'accuracy', 'current_streak',
        'last_attempted_at',
    ];

    protected function casts(): array
    {
        return [
            'difficulty' => 'float',
            'attempts' => 'integer',
            'correct_count' => 'integer',
            'accuracy' => 'float',
            'current_streak' => 'integer',
            'last_attempted_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function topic(): BelongsTo
    {
        return $this->belongsTo(Topic::class);
    }
}

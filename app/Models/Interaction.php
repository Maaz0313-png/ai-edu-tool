<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Interaction extends Model
{
    use HasFactory;

    protected $fillable = [
        'learning_session_id', 'type',
        'content', 'user_response', 'is_correct',
        'response_time_ms', 'difficulty', 'occurred_at',
    ];

    protected function casts(): array
    {
        return [
            'content' => 'array',
            'user_response' => 'array',
            'is_correct' => 'boolean',
            'response_time_ms' => 'integer',
            'difficulty' => 'float',
            'occurred_at' => 'datetime',
        ];
    }

    public function learningSession(): BelongsTo
    {
        return $this->belongsTo(LearningSession::class);
    }
}

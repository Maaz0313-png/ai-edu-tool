<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class LearningSession extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id', 'topic_id', 'topic_label',
        'style_vector', 'dominant_style', 'difficulty',
        'start_time', 'end_time', 'score', 'total_questions',
    ];

    protected function casts(): array
    {
        return [
            'style_vector' => 'array',
            'difficulty' => 'float',
            'start_time' => 'datetime',
            'end_time' => 'datetime',
            'score' => 'integer',
            'total_questions' => 'integer',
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

    public function interactions(): HasMany
    {
        return $this->hasMany(Interaction::class);
    }
}

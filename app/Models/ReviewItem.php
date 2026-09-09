<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ReviewItem extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id', 'topic_id',
        'ease_factor', 'interval_days', 'repetitions', 'lapses',
        'due_at', 'last_reviewed_at', 'needs_relearning',
    ];

    protected function casts(): array
    {
        return [
            'ease_factor' => 'float',
            'interval_days' => 'integer',
            'repetitions' => 'integer',
            'lapses' => 'integer',
            'due_at' => 'datetime',
            'last_reviewed_at' => 'datetime',
            'needs_relearning' => 'boolean',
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

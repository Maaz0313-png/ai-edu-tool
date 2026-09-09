<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Topic extends Model
{
    use HasFactory;

    protected $fillable = [
        'slug', 'name', 'category', 'base_difficulty', 'aliases',
    ];

    protected function casts(): array
    {
        return [
            'base_difficulty' => 'float',
            'aliases' => 'array',
        ];
    }

    public function learningSessions(): HasMany
    {
        return $this->hasMany(LearningSession::class);
    }

    public function reviewItems(): HasMany
    {
        return $this->hasMany(ReviewItem::class);
    }

    public function progress(): HasMany
    {
        return $this->hasMany(UserTopicProgress::class);
    }
}

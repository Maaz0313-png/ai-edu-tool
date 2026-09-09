<?php

namespace Database\Seeders;

use App\Models\Topic;
use Illuminate\Database\Seeder;

class DemoContentSeeder extends Seeder
{
    public function run(): void
    {
        $topics = [
            ['name' => 'Photosynthesis', 'base_difficulty' => 0.4, 'category' => 'biology'],
            ['name' => 'Quadratic Equations', 'base_difficulty' => 0.5, 'category' => 'math'],
            ['name' => 'The French Revolution', 'base_difficulty' => 0.45, 'category' => 'history'],
            ['name' => 'Cell Mitosis', 'base_difficulty' => 0.55, 'category' => 'biology'],
            ['name' => 'The American Revolution', 'base_difficulty' => 0.45, 'category' => 'history'],
        ];

        foreach ($topics as $topic) {
            Topic::firstOrCreate(
                ['slug' => str($topic['name'])->slug()->limit(120)->value()],
                $topic
            );
        }
    }
}

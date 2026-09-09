<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->json('learning_style')->nullable()->after('password');
            $table->float('style_confidence')->default(0.0)->after('learning_style');
        });

        Schema::create('topics', function (Blueprint $table) {
            $table->id();
            $table->string('slug')->unique();
            $table->string('name');
            $table->string('category')->nullable();
            $table->float('base_difficulty')->default(0.5);
            $table->json('aliases')->nullable();
            $table->timestamps();
        });

        Schema::create('learning_sessions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('topic_id')->nullable()->constrained()->nullOnDelete();
            $table->string('topic_label');
            $table->json('style_vector')->nullable();
            $table->string('dominant_style')->nullable();
            $table->float('difficulty')->default(0.5);
            $table->timestamp('start_time')->useCurrent();
            $table->timestamp('end_time')->nullable();
            $table->unsignedTinyInteger('score')->nullable();
            $table->unsignedTinyInteger('total_questions')->nullable();
            $table->timestamps();
        });

        Schema::create('interactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('learning_session_id')->constrained('learning_sessions')->cascadeOnDelete();
            $table->string('type');
            $table->json('content')->nullable();
            $table->json('user_response')->nullable();
            $table->boolean('is_correct')->nullable();
            $table->unsignedInteger('response_time_ms')->nullable();
            $table->float('difficulty')->nullable();
            $table->timestamp('occurred_at')->useCurrent();
            $table->timestamps();

            $table->index(['learning_session_id', 'type']);
        });

        Schema::create('review_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('topic_id')->constrained()->cascadeOnDelete();
            $table->float('ease_factor')->default(2.5);
            $table->unsignedInteger('interval_days')->default(0);
            $table->unsignedInteger('repetitions')->default(0);
            $table->unsignedInteger('lapses')->default(0);
            $table->timestamp('due_at')->nullable();
            $table->timestamp('last_reviewed_at')->nullable();
            $table->boolean('needs_relearning')->default(false);
            $table->timestamps();

            $table->unique(['user_id', 'topic_id']);
            $table->index('due_at');
        });

        Schema::create('user_topic_progress', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('topic_id')->constrained()->cascadeOnDelete();
            $table->float('difficulty')->default(0.5);
            $table->unsignedInteger('attempts')->default(0);
            $table->unsignedInteger('correct_count')->default(0);
            $table->float('accuracy')->default(0.0);
            $table->timestamp('last_attempted_at')->nullable();
            $table->timestamps();

            $table->unique(['user_id', 'topic_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_topic_progress');
        Schema::dropIfExists('review_items');
        Schema::dropIfExists('interactions');
        Schema::dropIfExists('learning_sessions');
        Schema::dropIfExists('topics');

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['learning_style', 'style_confidence']);
        });
    }
};

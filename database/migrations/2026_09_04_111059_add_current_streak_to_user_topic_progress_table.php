<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('user_topic_progress', function (Blueprint $table) {
            $table->unsignedInteger('current_streak')->default(0)->after('accuracy');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('user_topic_progress', function (Blueprint $table) {
            $table->dropColumn('current_streak');
        });
    }
};

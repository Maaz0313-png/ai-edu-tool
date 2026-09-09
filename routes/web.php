<?php

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\InteractionController;
use App\Http\Controllers\LearnController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\QuizController;
use App\Http\Controllers\ReviewController;
use App\Http\Controllers\SessionsController;
use App\Http\Controllers\TopicController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return auth()->check()
        ? redirect()->route('dashboard')
        : Inertia::render('Home', [
            'name' => config('app.name', 'CogniPath'),
        ]);
})->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');
    Route::post('/dashboard/onboarding', [DashboardController::class, 'storeOnboardingStep'])->name('dashboard.onboarding.store');
    Route::post('/dashboard/privacy-consent', [DashboardController::class, 'acceptPrivacy'])->name('dashboard.privacy.accept');
    Route::get('/dashboard/export', [DashboardController::class, 'exportData'])->name('dashboard.export');

    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile/learning-data', [ProfileController::class, 'destroyLearningData'])->name('profile.learning-data.destroy');

    Route::get('/topics', [TopicController::class, 'index'])->name('topics.index');
    Route::post('/topics', [TopicController::class, 'store'])->middleware('throttle:5,1')->name('topics.store');

    Route::get('/learn/{session}', [LearnController::class, 'show'])->middleware('throttle:5,1')->name('learn.show');
    Route::post('/learn/{session}/regenerate', [LearnController::class, 'regenerate'])->middleware('throttle:3,1')->name('learn.regenerate');
    Route::post('/learn/{session}/end', [LearnController::class, 'end'])->name('learn.end');

    Route::get('/quiz/{session}', [QuizController::class, 'show'])->middleware('throttle:5,1')->name('quiz.show');
    Route::post('/quiz/{session}/generate', [QuizController::class, 'generate'])->middleware('throttle:3,1')->name('quiz.generate');
    Route::post('/quiz/{session}', [QuizController::class, 'submit'])->name('quiz.submit');

    Route::get('/sessions', [SessionsController::class, 'index'])->name('sessions.index');
    Route::get('/sessions/{session}/summary', [SessionsController::class, 'summary'])->name('sessions.summary');
    Route::delete('/sessions/{session}', [SessionsController::class, 'destroy'])->name('sessions.destroy');

    Route::get('/review', [ReviewController::class, 'index'])->name('review.index');
    Route::post('/review/{reviewItem}/mark', [ReviewController::class, 'review'])->name('review.review');

    Route::post('/interactions', [InteractionController::class, 'store'])->name('interactions.store');
});

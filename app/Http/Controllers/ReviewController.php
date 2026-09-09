<?php

namespace App\Http\Controllers;

use App\Services\ReviewScheduler;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ReviewController extends Controller
{
    public function index(Request $request): Response
    {
        $scheduler = new ReviewScheduler($request->user());
        $items = $scheduler->getDueItems();
        $stats = $scheduler->getStats();

        return Inertia::render('Review/Index', [
            'items' => $items,
            'stats' => $stats,
        ]);
    }

    public function review(Request $request, int $reviewItem): RedirectResponse
    {
        $validated = $request->validate([
            'correct' => ['required', 'boolean'],
        ]);

        $scheduler = new ReviewScheduler($request->user());
        $scheduler->markReviewed($reviewItem, $validated['correct']);

        return back();
    }
}

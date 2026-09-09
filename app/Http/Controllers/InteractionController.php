<?php

namespace App\Http\Controllers;

use App\Models\LearningSession;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class InteractionController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'session_id' => ['required', 'integer', 'exists:learning_sessions,id'],
            'signals' => ['required', 'array'],
            'signals.*.type' => ['required', 'string', 'max:50'],
            'signals.*.value' => ['nullable'],
            'clickRatePerSec' => ['nullable', 'numeric'],
        ]);

        $session = LearningSession::where('user_id', $request->user()->id)
            ->findOrFail($validated['session_id']);

        return response()->json(['status' => 'disabled', 'reason' => 'Behavioral tracking is not used for personalization.']);
    }
}

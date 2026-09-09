<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class EmailVerificationPromptController extends Controller
{
    public function __invoke(): Response|RedirectResponse
    {
        return $this->redirectIfVerified()
            ?: Inertia::render('Auth/VerifyEmail');
    }

    protected function redirectIfVerified(): ?RedirectResponse
    {
        return request()->user()->hasVerifiedEmail()
            ? redirect()->intended(route('dashboard', absolute: false))
            : null;
    }
}

<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SecureHeaders
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        $viteHosts = [];
        if (! app()->environment('production')) {
            $viteHosts = ['http://localhost:5173', 'http://127.0.0.1:5173', 'ws://127.0.0.1:5173'];
        }

        $scriptSrc = "'self' 'unsafe-inline' 'unsafe-eval'".($viteHosts ? ' '.implode(' ', array_filter($viteHosts, fn ($h) => str_starts_with($h, 'http'))) : '');
        $styleSrc = "'self' 'unsafe-inline' https://fonts.bunny.net".($viteHosts ? ' '.implode(' ', array_filter($viteHosts, fn ($h) => str_starts_with($h, 'http'))) : '');
        $connectSrc = "'self'".($viteHosts ? ' '.implode(' ', $viteHosts) : '');
        $workerSrc = "'self' blob:".($viteHosts ? ' '.implode(' ', array_filter($viteHosts, fn ($h) => str_starts_with($h, 'http'))) : '');

        $response->headers->set('Content-Security-Policy', implode('; ', array_filter([
            "default-src 'self'",
            "script-src {$scriptSrc}",
            "style-src {$styleSrc}",
            "img-src 'self' data: https:",
            "font-src 'self' data: https://fonts.bunny.net",
            "connect-src {$connectSrc}",
            "worker-src {$workerSrc}",
            "frame-ancestors 'none'",
            "base-uri 'self'",
            "form-action 'self'",
        ])));

        $response->headers->set('X-Content-Type-Options', 'nosniff');
        $response->headers->set('X-Frame-Options', 'DENY');
        $response->headers->set('Referrer-Policy', 'strict-origin-when-cross-origin');
        $response->headers->set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

        return $response;
    }
}

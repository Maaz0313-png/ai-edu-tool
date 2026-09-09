<?php

namespace App\Http\Middleware;

use Illuminate\Foundation\Http\Middleware\VerifyCsrfToken as Middleware;

class VerifyCsrfToken extends Middleware
{
    protected function tokensExcept(array $tokens): array
    {
        return array_merge($tokens, [
            '/interactions',
        ]);
    }
}

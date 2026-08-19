<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureLocalRequest
{
    public function handle(Request $request, Closure $next): Response
    {
        abort_unless(
            in_array($request->server('REMOTE_ADDR'), ['127.0.0.1', '::1'], true),
            Response::HTTP_FORBIDDEN,
            'La biblioteca de MixDeck solo está disponible desde este computador.',
        );

        return $next($request);
    }
}

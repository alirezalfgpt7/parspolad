<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SetLocaleFromRequest
{
    public function handle(Request $request, Closure $next): Response
    {
        $previousLocale = app()->getLocale();
        $locale = strtolower(substr((string) $request->header('Accept-Language', ''), 0, 2));
        app()->setLocale(in_array($locale, ['fa', 'en'], true) ? $locale : config('app.locale'));

        try {
            return $next($request);
        } finally {
            app()->setLocale($previousLocale);
        }
    }
}

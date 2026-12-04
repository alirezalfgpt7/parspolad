<?php

namespace App\Rules;

use App\Services\CaptchaChallengeService;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

class CaptchaAnswer implements ValidationRule
{
    public function __construct(private readonly mixed $key)
    {
    }

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        $key = is_string($this->key) ? $this->key : null;
        if (! app(CaptchaChallengeService::class)->consume($key, $value)) {
            $fail('کد امنیتی واردشده معتبر نیست یا زمان آن به پایان رسیده است.');
        }
    }
}

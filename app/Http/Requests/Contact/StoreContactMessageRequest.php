<?php

namespace App\Http\Requests\Contact;

use App\Rules\CaptchaAnswer;
use Illuminate\Foundation\Http\FormRequest;

class StoreContactMessageRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $isRfq = $this->input('type') === 'rfq';
        $captchaKey = $this->input('captcha_key');

        return [
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'email' => ['required', 'email', 'max:160'],
            'phone' => ['required', 'string', $isRfq ? 'min:8' : 'min:7', 'max:30'],
            'company' => ['required_if:type,rfq', 'nullable', 'string', 'min:2', 'max:160'],
            'subject' => ['required', 'string', $isRfq ? 'min:4' : 'min:3', 'max:255'],
            'message' => ['required', 'string', 'max:5000'],
            'type' => ['required', 'in:contact,rfq,ticket'],
            'attachment_url' => ['nullable', 'string', 'max:255'],
            'website' => ['prohibited'],
            'captcha_key' => ['required', 'string', 'size:48', 'alpha_num'],
            'captcha' => ['bail', 'required', 'string', 'max:20', new CaptchaAnswer($captchaKey)],
        ];
    }
}

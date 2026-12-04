<?php

namespace App\Http\Requests\Ticket;

use App\Rules\CaptchaAnswer;
use Illuminate\Foundation\Http\FormRequest;

class StoreTicketReplyRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'email' => ['required', 'email', 'max:160'],
            'phone' => ['required', 'string', 'max:30'],
            'message' => ['required', 'string', 'min:5', 'max:5000'],
            'captcha_key' => ['required', 'string', 'size:48', 'alpha_num'],
            'captcha' => ['bail', 'required', 'string', 'max:20', new CaptchaAnswer($this->input('captcha_key'))],
            'website' => ['prohibited'],
        ];
    }
}

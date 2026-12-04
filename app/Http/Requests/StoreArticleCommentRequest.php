<?php

namespace App\Http\Requests;

use App\Rules\CaptchaAnswer;
use Illuminate\Foundation\Http\FormRequest;

class StoreArticleCommentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'author_name' => ['required', 'string', 'max:120'],
            'body' => ['required', 'string', 'min:10', 'max:2000'],
            'parent_id' => ['nullable', 'integer'],
            'website' => ['prohibited'],
            'captcha_key' => ['required', 'string', 'size:48', 'alpha_num'],
            'captcha' => ['bail', 'required', 'string', 'max:20', new CaptchaAnswer($this->input('captcha_key'))],
        ];
    }
}

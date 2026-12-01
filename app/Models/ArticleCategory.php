<?php

namespace App\Models;

class ArticleCategory extends ContentCategory
{
    protected const CATEGORY_TYPE = 'articles';

    protected $fillable = ['slug', 'name_fa', 'name_en'];
}

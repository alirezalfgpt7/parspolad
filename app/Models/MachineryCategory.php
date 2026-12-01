<?php

namespace App\Models;

class MachineryCategory extends ContentCategory
{
    protected const CATEGORY_TYPE = 'machinery';

    protected $fillable = ['slug', 'name_fa', 'name_en', 'sort_order', 'is_active'];
}

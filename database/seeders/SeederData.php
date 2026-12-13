<?php

namespace Database\Seeders;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use RuntimeException;

final class SeederData
{
    public static function databaseJson(string $filename): array
    {
        return self::readJson(database_path('seeders/data/'.$filename));
    }

    public static function resourceJson(string $filename): array
    {
        return self::readJson(resource_path($filename));
    }

    public static function upsert(string $modelClass, string $key, array $attributes): Model
    {
        $model = new $modelClass;

        return self::queryFor($modelClass)->updateOrCreate(
            [$key => $attributes[$key]],
            array_intersect_key($attributes, array_flip($model->getFillable())),
        );
    }

    public static function queryFor(string $modelClass): Builder
    {
        return in_array(SoftDeletes::class, class_uses_recursive($modelClass), true)
            ? $modelClass::withTrashed()
            : $modelClass::query();
    }

    private static function readJson(string $path): array
    {
        $contents = file_get_contents($path);

        if ($contents === false) {
            throw new RuntimeException("Unable to read seed data at [{$path}].");
        }

        $data = json_decode($contents, true, flags: JSON_THROW_ON_ERROR);
        if (! is_array($data)) {
            throw new RuntimeException("Seed data at [{$path}] must contain a JSON object.");
        }

        return $data;
    }
}

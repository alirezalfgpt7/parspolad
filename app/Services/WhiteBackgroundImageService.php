<?php

namespace App\Services;

use RuntimeException;

class WhiteBackgroundImageService
{
    public function process(string $contents): string
    {
        $source = @imagecreatefromstring($contents);
        if ($source === false) {
            throw new RuntimeException('Unable to decode image for white-background removal.');
        }

        $width = imagesx($source);
        $height = imagesy($source);
        $output = imagecreatetruecolor($width, $height);
        if ($output === false) {
            imagedestroy($source);
            throw new RuntimeException('Unable to create transparent image.');
        }

        imagealphablending($output, false);
        imagesavealpha($output, true);
        $transparent = imagecolorallocatealpha($output, 0, 0, 0, 127);
        imagefill($output, 0, 0, $transparent);
        imagecopy($output, $source, 0, 0, 0, 0, $width, $height);

        for ($y = 0; $y < $height; $y++) {
            for ($x = 0; $x < $width; $x++) {
                $color = imagecolorat($source, $x, $y);
                $alpha = ($color >> 24) & 0x7f;
                $red = ($color >> 16) & 0xff;
                $green = ($color >> 8) & 0xff;
                $blue = $color & 0xff;

                if ($alpha < 64 && $red >= 245 && $green >= 245 && $blue >= 245) {
                    imagesetpixel($output, $x, $y, $transparent);
                }
            }
        }

        ob_start();
        $saved = imagepng($output);
        $processed = ob_get_clean();
        imagedestroy($output);
        imagedestroy($source);

        if (! $saved || ! is_string($processed) || $processed === '') {
            throw new RuntimeException('Unable to encode transparent image.');
        }

        return $processed;
    }
}

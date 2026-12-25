<?php

declare(strict_types=1);

use App\Http\Controllers\TrailRunController;
use Illuminate\Contracts\Console\Kernel;

$root = dirname(__DIR__);
require $root . '/vendor/autoload.php';

/** @var \Illuminate\Foundation\Application $app */
$app = require $root . '/bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

$distDir = $root . '/dist';
$buildSrc = $root . '/public/build';
$buildDst = $distDir . '/build';
$imagesSrc = $root . '/public/images';
$imagesDst = $distDir . '/images';
$apiDir = $distDir . '/api';

if (!is_dir($distDir)) {
    mkdir($distDir, 0775, true);
}
if (!is_dir($apiDir)) {
    mkdir($apiDir, 0775, true);
}

// Render root view via controller
$controller = $app->make(TrailRunController::class);
$html = $controller->index()->render();

// Ensure Vite and public asset URLs are root-relative for static hosting
$appUrl = rtrim((string) config('app.url', ''), '/');
if ($appUrl !== '') {
    $html = str_replace($appUrl . '/build/', '/build/', $html);
    $html = str_replace($appUrl . '/images/', '/images/', $html);
}

file_put_contents($distDir . '/index.html', $html);

// Export route GeoJSON endpoint
$json = $controller->routeGeoJson()->getContent();
file_put_contents($apiDir . '/route-10k.json', $json !== false ? $json : '{}');

// Recursive copy helper for public/build -> dist/build
function copyDirectory(string $src, string $dst): void
{
    if (!is_dir($src)) {
        fwrite(STDERR, "Missing build directory: {$src}\n");
        exit(1);
    }
    if (!is_dir($dst)) {
        mkdir($dst, 0775, true);
    }
    $items = scandir($src);
    if ($items === false) {
        return;
    }
    foreach ($items as $item) {
        if ($item === '.' || $item === '..') {
            continue;
        }
        $from = $src . '/' . $item;
        $to = $dst . '/' . $item;
        if (is_dir($from)) {
            copyDirectory($from, $to);
        } else {
            copy($from, $to);
        }
    }
}

copyDirectory($buildSrc, $buildDst);

if (is_dir($imagesSrc)) {
    copyDirectory($imagesSrc, $imagesDst);
}

foreach (['favicon.ico', 'robots.txt'] as $staticFile) {
    $from = $root . '/public/' . $staticFile;
    if (is_file($from)) {
        copy($from, $distDir . '/' . $staticFile);
    }
}

echo "Exported static site to {$distDir}\n";

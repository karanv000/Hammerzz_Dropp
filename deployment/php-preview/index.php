<?php
declare(strict_types=1);

header('X-Robots-Tag: noindex, nofollow, noarchive');
header('Cache-Control: private, no-store');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: no-referrer');

function stop(int $code, string $message): never {
    http_response_code($code);
    header('Content-Type: text/plain; charset=UTF-8');
    echo $message;
    exit;
}

function serveVideo(string $asset, string $method): never {
    $size = filesize($asset);
    if ($size === false) stop(503, 'Preview video unavailable.');

    header('Accept-Ranges: bytes');
    $start = 0;
    $end = $size - 1;
    $range = trim((string) ($_SERVER['HTTP_RANGE'] ?? ''));
    // Supply the full representation when a client requests an unverified If-Range validator.
    if ($method === 'GET' && $range !== '' && !isset($_SERVER['HTTP_IF_RANGE'])) {
        $valid = preg_match('/^bytes=([0-9]*)-([0-9]*)$/iD', $range, $bounds)
            && ($bounds[1] !== '' || $bounds[2] !== '');
        if ($valid) {
            if ($bounds[1] === '') {
                $start = max(0, $size - (int) $bounds[2]);
            } else {
                $start = (int) $bounds[1];
                if ($bounds[2] !== '') $end = min($end, (int) $bounds[2]);
            }
        }
        if (!$valid || $start > $end) {
            http_response_code(416);
            header("Content-Range: bytes */$size");
            header('Content-Length: 0');
            exit;
        }
        http_response_code(206);
        header("Content-Range: bytes $start-$end/$size");
    }
    $length = $end - $start + 1;
    header("Content-Length: $length");
    if ($method === 'HEAD' || $length === 0) exit;

    $video = fopen($asset, 'rb');
    $output = fopen('php://output', 'wb');
    if ($video === false || $output === false) {
        header_remove('Content-Range');
        header_remove('Content-Length');
        stop(503, 'Preview video unavailable.');
    }
    stream_copy_to_stream($video, $output, $length, $start);
    fclose($video);
    fclose($output);
    exit;
}

$store = dirname(__DIR__) . '/ddropp-private-content';
$previewOrigin = 'https://youthful-white-bee-92.hostingersite.com';

$method = (string) ($_SERVER['REQUEST_METHOD'] ?? 'GET');
$encodedPath = parse_url((string) ($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH);
if (!is_string($encodedPath)) stop(404, 'Preview page not found.');
$path = rawurldecode($encodedPath);
if (!str_starts_with($path, '/') || preg_match('/[\x00-\x1f\x7f\\\\]/', $path)) stop(404, 'Preview page not found.');
$manifestText = @file_get_contents($store . '/manifest.json');
$manifest = $manifestText === false ? null : json_decode($manifestText, true);
if (!is_array($manifest)) stop(503, 'Preview content not found.');

if ($path === '/api/booking') {
    if ($method !== 'POST') stop(405, 'Submit a demo reservation using POST.');
    require $store . '/sandbox.php';
    booking_response($store, $manifest['events']);
}
if ($method !== 'GET' && $method !== 'HEAD') stop(405, 'Only GET and HEAD are supported here.');

$route = $path === '/' ? '/' : rtrim($path, '/');
$snapshot = $manifest['pages'][$route] ?? null;
if ($route === '/reservations') {
    $event = $_GET['event'] ?? 'sandbox-night';
    $type = ($_GET['type'] ?? null) === 'table' ? 'table' : 'entry';
    if (!is_string($event) || !in_array($event, $manifest['events'], true)) $event = 'sandbox-night';
    $snapshot = $manifest['reservations'][$event][$type] ?? $snapshot;
}
if (is_string($snapshot)) {
    $html = @file_get_contents($store . '/pages/' . $snapshot);
    if ($html === false) stop(503, 'Preview page unavailable.');
    header('Content-Type: text/html; charset=UTF-8');
    if ($method === 'HEAD') exit;
    if ($route === '/reservations') {
        // Keep each no-JavaScript form submission independent across reviewers.
        if (preg_match('/name="requestId"\s+value="([a-zA-Z0-9_-]+)"/', $html, $id)) {
            $html = str_replace($id[1], bin2hex(random_bytes(16)), $html);
        }
    }
    echo str_replace($manifest['origin'], $previewOrigin, $html);
    exit;
}

$assets = realpath($store . '/assets');
$asset = $assets === false ? false : realpath($assets . $path);
if ($asset === false || !str_starts_with($asset, $assets . DIRECTORY_SEPARATOR) || !is_file($asset)) {
    stop(404, 'Preview page not found.');
}
$types = [
    'css' => 'text/css; charset=UTF-8', 'js' => 'text/javascript; charset=UTF-8', 'woff' => 'font/woff', 'woff2' => 'font/woff2',
    'webp' => 'image/webp', 'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png', 'svg' => 'image/svg+xml', 'ico' => 'image/x-icon',
    'mp4' => 'video/mp4',
    'txt' => 'text/plain; charset=UTF-8', 'xml' => 'application/xml; charset=UTF-8', 'json' => 'application/json; charset=UTF-8',
];
$type = $types[strtolower(pathinfo($asset, PATHINFO_EXTENSION))] ?? null;
if ($type === null) stop(404, 'Preview file not found.');
header('Content-Type: ' . $type);
if ($type === 'video/mp4') serveVideo($asset, $method);
if ($method !== 'HEAD') {
    if ($path === '/sitemap.xml') echo str_replace($manifest['origin'], $previewOrigin, (string) file_get_contents($asset));
    else readfile($asset);
}

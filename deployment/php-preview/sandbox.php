<?php
declare(strict_types=1);

function booking_response(string $store, array $events): never {
    $media = strtolower(trim(explode(';', (string) ($_SERVER['CONTENT_TYPE'] ?? ''))[0]));
    $isForm = $media === 'application/x-www-form-urlencoded';
    $reply = ['status' => 'invalid', 'message' => 'Check the demo reservation details and try again.'];
    $fields = null;
    if (($isForm || $media === 'application/json') && ($_SERVER['HTTP_SEC_FETCH_SITE'] ?? '') !== 'cross-site') {
        $raw = file_get_contents('php://input', false, null, 0, 4097);
        if (is_string($raw) && strlen($raw) <= 4096) {
            if ($isForm && count(explode('&', $raw)) === 5) {
                parse_str($raw, $fields);
                if (isset($fields['partySize']) && is_string($fields['partySize']) && preg_match('/^(?:[1-9]|1[0-2])$/D', $fields['partySize'])) {
                    $fields['partySize'] = (int) $fields['partySize'];
                }
            } elseif (!$isForm) $fields = json_decode($raw, true);
        }
    }

    if (is_array($fields) && count($fields) === 5 && isset($fields['event'], $fields['partySize'], $fields['type'], $fields['scenario'], $fields['requestId'])
        && is_string($fields['event']) && in_array($fields['event'], $events, true)
        && is_int($fields['partySize']) && $fields['partySize'] >= 1 && $fields['partySize'] <= 12
        && in_array($fields['type'], ['entry', 'table'], true) && in_array($fields['scenario'], ['available', 'retry'], true)
        && is_string($fields['requestId']) && preg_match('/^[a-zA-Z0-9_-]{8,80}$/D', $fields['requestId'])) {
        $reply = booking_sandbox($store, $fields);
    }

    $codes = ['accepted' => 200, 'invalid' => 400, 'conflict' => 409, 'retry' => 503];
    http_response_code($codes[$reply['status']]);
    if (!$isForm) {
        header('Content-Type: application/json; charset=UTF-8');
        echo json_encode($reply, JSON_INVALID_UTF8_SUBSTITUTE);
        exit;
    }

    header('Content-Type: text/html; charset=UTF-8');
    header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
    $escape = static fn(string $value): string => htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $title = $reply['status'] === 'accepted' ? 'Sandbox request accepted' : ($reply['status'] === 'retry' ? 'Your request can be retried' : 'Check your demo request');
    echo '<!doctype html><html lang="en-IN"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>' . $escape($title) . ' · D-DROPP</title>'
        . '<style>body{background:#090909;color:#f4ecda;font:1rem/1.5 system-ui}main{max-width:35rem;margin:12vh auto;padding:1.5rem}a,button{color:#d5c38a}button{font:inherit;background:#17140d;border:1px solid;padding:.8em;margin-bottom:1em}</style>'
        . '<main><h1>' . $escape($title) . '</h1><p>This is a sandbox. No real reservation or payment was made.</p>';
    if (isset($reply['reference'])) echo '<p>Demo reference <strong>' . $escape($reply['reference']) . '</strong></p>';
    else echo '<p>' . $escape($reply['message']) . '</p>';
    if ($reply['status'] === 'retry' && is_array($fields)) {
        echo '<form method="post" action="/api/booking">';
        foreach ($fields as $key => $value) echo '<input type="hidden" name="' . $escape($key) . '" value="' . $escape((string) $value) . '">';
        echo '<button type="submit">Retry demo request</button></form>';
    }
    echo '<a href="/reservations">Back to reservations</a></main></html>';
    exit;
}

function booking_sandbox(string $store, array $fields): array {
    $retry = ['status' => 'retry', 'message' => 'The sandbox is temporarily unavailable. Retry with the same details.'];
    $file = @fopen($store . '/sandbox-state.json', 'c+');
    if ($file === false) return $retry;
    try {
        if (!flock($file, LOCK_EX)) return $retry;
        $entries = json_decode((string) stream_get_contents($file), true) ?? [];
        $now = time();
        foreach ($entries as $key => $entry) if (($entry['until'] ?? 0) <= $now) unset($entries[$key]);
        $key = hash('sha256', $fields['requestId']);
        $signature = hash('sha256', json_encode([$fields['event'], $fields['partySize'], $fields['type'], $fields['scenario']]));
        $old = $entries[$key] ?? null;
        if (is_array($old) && $old['signature'] !== $signature) return ['status' => 'conflict', 'message' => 'This request ID was used with different details. Start a new demo request.'];
        if ($old && isset($old['accepted'])) return $old['accepted'];
        if (!$old && count($entries) >= 2048) return $retry;
        $entries[$key] = $old ?? ['signature' => $signature, 'until' => $now + 1800];
        if (!$old && $fields['scenario'] === 'retry') {
            $result = ['status' => 'retry', 'message' => 'The sandbox simulated a temporary interruption. Retry with the same details.'];
        } else {
            $result = ['status' => 'accepted', 'message' => 'Sandbox request accepted', 'reference' => 'DEMO-' . strtoupper(bin2hex(random_bytes(6)))];
            $entries[$key]['accepted'] = $result;
        }
        $data = json_encode($entries);
        if (!is_string($data) || !rewind($file) || !ftruncate($file, 0) || fwrite($file, $data) !== strlen($data) || !fflush($file)) return $retry;
        return $result;
    } finally { fclose($file); }
}

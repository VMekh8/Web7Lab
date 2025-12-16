<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
date_default_timezone_set('Europe/Kyiv');

$raw = file_get_contents('php://input');
$data = json_decode($raw, true);

if (!is_array($data) || !isset($data['events']) || !is_array($data['events'])) {
  http_response_code(400);
  echo json_encode(['error' => 'Invalid payload']);
  exit;
}

$path = __DIR__ . '/../data/events.jsonl';
$fp = fopen($path, 'ab');
if ($fp === false) {
  http_response_code(500);
  echo json_encode(['error' => 'Cannot open log file']);
  exit;
}

flock($fp, LOCK_EX);

$count = 0;
foreach ($data['events'] as $evt) {
  if (!is_array($evt)) continue;

  // Фіксуємо серверний час "flush" (коли саме зливали)
  $serverMs = (int) round(microtime(true) * 1000);
  $serverTimeISO = (new DateTimeImmutable('now'))->format(DateTimeInterface::ATOM);

  $row = [
    'seq' => $evt['seq'] ?? null,
    'type' => ($evt['type'] ?? 'unknown') . '_localFlush',
    'message' => $evt['message'] ?? '',
    'localTimeISO' => $evt['localTimeISO'] ?? null,
    'localMs' => $evt['localMs'] ?? null,
    'serverTimeISO' => $serverTimeISO,
    'serverMs' => $serverMs,
  ];

  fwrite($fp, json_encode($row, JSON_UNESCAPED_UNICODE) . PHP_EOL);
  $count++;
}

flock($fp, LOCK_UN);
fclose($fp);

echo json_encode(['ok' => true, 'flushed' => $count], JSON_UNESCAPED_UNICODE);

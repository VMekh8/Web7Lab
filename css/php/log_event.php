<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

// Вистави свій timezone (для України логічно Europe/Kyiv)
date_default_timezone_set('Europe/Kyiv');

$raw = file_get_contents('php://input');
$data = json_decode($raw, true);

if (!is_array($data)) {
  http_response_code(400);
  echo json_encode(['error' => 'Invalid JSON']);
  exit;
}

$serverMs = (int) round(microtime(true) * 1000);
$serverTimeISO = (new DateTimeImmutable('now'))->format(DateTimeInterface::ATOM);

$event = [
  'seq' => $data['seq'] ?? null,
  'type' => $data['type'] ?? 'unknown',
  'message' => $data['message'] ?? '',
  'localTimeISO' => $data['localTimeISO'] ?? null,
  'localMs' => $data['localMs'] ?? null,
  'serverTimeISO' => $serverTimeISO,
  'serverMs' => $serverMs,
];

$path = __DIR__ . '/../data/events.jsonl';

// Безпечно дописуємо з блокуванням
$line = json_encode($event, JSON_UNESCAPED_UNICODE) . PHP_EOL;
$fp = fopen($path, 'ab');
if ($fp === false) {
  http_response_code(500);
  echo json_encode(['error' => 'Cannot open log file']);
  exit;
}

flock($fp, LOCK_EX);
fwrite($fp, $line);
flock($fp, LOCK_UN);
fclose($fp);

echo json_encode([
  'ok' => true,
  'serverTimeISO' => $serverTimeISO,
  'serverMs' => $serverMs
], JSON_UNESCAPED_UNICODE);

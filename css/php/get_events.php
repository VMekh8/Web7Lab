<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
date_default_timezone_set('Europe/Kyiv');

$path = __DIR__ . '/../data/events.jsonl';

if (!file_exists($path)) {
  echo json_encode(['events' => []], JSON_UNESCAPED_UNICODE);
  exit;
}

$lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
$events = [];

foreach ($lines as $line) {
  $row = json_decode($line, true);
  if (is_array($row)) $events[] = $row;
}

echo json_encode(['events' => $events], JSON_UNESCAPED_UNICODE);

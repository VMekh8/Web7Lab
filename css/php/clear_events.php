<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
$path = __DIR__ . '/../data/events.jsonl';
file_put_contents($path, '');
echo json_encode(['ok' => true]);

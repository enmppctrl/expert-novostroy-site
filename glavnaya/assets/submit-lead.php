<?php
declare(strict_types=1);

header('Cache-Control: no-store');
$wantsJson = strpos($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json') !== false;

function respond(int $status, string $message, bool $json): void
{
    http_response_code($status);
    if ($json) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['message' => $message], JSON_UNESCAPED_UNICODE);
    } else {
        header('Content-Type: text/plain; charset=utf-8');
        echo $message;
    }
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    respond(405, 'Используйте форму на главной странице.', $wantsJson);
}
if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 16000) {
    respond(413, 'Слишком большой объём данных.', $wantsJson);
}
if (!empty($_POST['website'])) {
    respond(400, 'Не удалось обработать заявку.', $wantsJson);
}

function field(string $name, int $limit): string
{
    $value = $_POST[$name] ?? '';
    return is_string($value) ? substr(trim(str_replace("\0", '', $value)), 0, $limit) : '';
}

$name = field('name', 200);
$phone = field('phone', 60);
$digits = preg_replace('/\D/', '', $phone);
if ($name === '' || strlen($digits) < 10 || strlen($digits) > 15 || empty($_POST['consent'])) {
    respond(422, 'Укажите имя, корректный телефон и согласие на обработку данных.', $wantsJson);
}
$topics = $_POST['topic'] ?? [];
$allowedTopics = ['Приёмка', 'Срочно', 'Тепловизор', 'ПИК', 'Самолёт', 'Дистанционно'];
$topics = is_array($topics) ? array_intersect($allowedTopics, array_filter($topics, 'is_string')) : [];
$scenarios = [
    'invited' => 'Пригласили на приёмку',
    'delay' => 'Задержка передачи по ДДУ',
    'expertise' => 'Строительная экспертиза',
    'court' => 'Спор с застройщиком',
    'other' => 'Другая ситуация',
];
$scenario = $scenarios[field('scenario', 30)] ?? '';
$body = "Имя: " . $name . "\nТелефон: " . $phone
    . "\nEmail: " . field('email', 254)
    . "\nСитуация: " . $scenario
    . "\nЖилой комплекс: " . field('complex', 300)
    . "\nПлощадь: " . field('area', 40)
    . "\nСрок передачи: " . field('transfer_deadline', 20)
    . "\nОтделка: " . field('finish', 100)
    . "\nИнтересующие услуги: " . implode(', ', $topics)
    . "\nСитуация: " . field('comment', 4000);
$subject = '=?UTF-8?B?' . base64_encode('Заявка с сайта Эксперт Новострой') . '?=';
$headers = ['Content-Type: text/plain; charset=UTF-8', 'From: info@expert-novostroy.ru'];
if (!function_exists('mail') || !@mail('info@expert-novostroy.ru', $subject, $body, implode("\r\n", $headers))) {
    respond(503, 'Не удалось отправить заявку. Попробуйте позже или напишите нам в мессенджере.', $wantsJson);
}
if (!$wantsJson) {
    header('Location: /thanks.php', true, 303);
    exit;
}
respond(200, 'Заявка отправлена.', true);

<?php
// Приём заявок с сайта: письмо уходит на почту, куда приходили заявки со старого сайта.
const MAIL_TO   = 'NadezhdaNikKan@yandex.ru';
const MAIL_FROM = 'email@kanadnikstudy.ru';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function reply($code, $ok, $error = '') {
    http_response_code($code);
    echo json_encode($ok ? ['ok' => true] : ['ok' => false, 'error' => $error], JSON_UNESCAPED_UNICODE);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') reply(405, false, 'method');

// Ловушка для ботов: скрытое поле, которое человек не заполняет.
if (!empty($_POST['website'])) reply(200, true);

$clean = function ($v, $max) {
    $v = trim((string)($v ?? ''));
    $v = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $v);
    return mb_substr($v, 0, $max);
};
$name    = $clean($_POST['name'] ?? '', 100);
$contact = $clean($_POST['contact'] ?? '', 100);
$message = $clean($_POST['message'] ?? '', 2000);

$isEmail = (bool)filter_var($contact, FILTER_VALIDATE_EMAIL);
$isPhone = strlen(preg_replace('/\D/', '', $contact)) >= 10;
if ($name === '' || !($isEmail || $isPhone)) reply(422, false, 'fields');
if (empty($_POST['consent'])) reply(422, false, 'consent');

// Не больше одной заявки с одного адреса за 30 секунд.
$lock = sys_get_temp_dir() . '/kanadnik-form-' . md5($_SERVER['REMOTE_ADDR'] ?? '');
if (is_file($lock) && time() - filemtime($lock) < 30) reply(429, false, 'often');
@touch($lock);

$oneLine = function ($v) { return str_replace(["\r", "\n"], ' ', $v); };
$body = "Новая заявка с сайта kanadnikstudy.ru\n\n"
      . "Имя: {$oneLine($name)}\n"
      . "Контакт: {$oneLine($contact)}\n"
      . ($message !== '' ? "Класс и цель занятий:\n{$message}\n" : '')
      . "\nСогласие с политикой конфиденциальности и на обработку персональных данных получено.\n"
      . 'Отправлено: ' . date('d.m.Y H:i') . "\n";

$headers = [
    'From: =?UTF-8?B?' . base64_encode('Сайт КаНадНик') . '?= <' . MAIL_FROM . '>',
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
];
if ($isEmail) $headers[] = 'Reply-To: ' . $oneLine($contact);

$subject = '=?UTF-8?B?' . base64_encode('Заявка с сайта: ' . $oneLine($name)) . '?=';
$sent = mail(MAIL_TO, $subject, $body, implode("\r\n", $headers), '-f' . MAIL_FROM);

$sent ? reply(200, true) : reply(500, false, 'mail');

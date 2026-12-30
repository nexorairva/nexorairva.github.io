<?php
/*
 * NEXORA AIR · envío de correos desde tu hosting (cPanel)
 *
 * 1. Crea en cPanel las cuentas de correo que vayas a usar (operaciones@, contacto@, direccion@… de tu dominio).
 * 2. Sube este archivo por el Administrador de archivos a public_html/nexora-mail/enviar-correo.php
 * 3. Cambia $TOKEN por una clave larga y secreta (por ejemplo 40 caracteres al azar). NO la copies a GitHub ni a documentos.
 * 4. En $PERMITIDAS escribe las cuentas desde las que se puede enviar (solo esas; cualquier otra usa $FROM).
 * 5. En Staff › Integraciones de la web añade una integración con:
 *      Dirección: https://tudominio/nexora-mail/enviar-correo.php
 *      Credencial: la misma clave que $TOKEN
 *      Remitente: NEXORA AIR <operaciones@tudominio>
 *    Los correos de alta salen con ese remitente. Los de Staff › Comunicación › Correos eligen la cuenta al enviar.
 */
$TOKEN = 'CAMBIA-ESTA-CLAVE-POR-UNA-LARGA-Y-SECRETA';
$FROM  = 'operaciones@nexoraair.com';          // remitente por defecto; debe ser una cuenta de TU dominio
$PERMITIDAS = ['operaciones@nexoraair.com', 'contacto@nexoraair.com', 'direccion@nexoraair.com'];
$NAME  = 'NEXORA AIR';

header('Content-Type: application/json; charset=utf-8');
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); exit('{"ok":false}'); }
$auth = $_SERVER['HTTP_AUTHORIZATION'] ?? ($_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '');
if (!hash_equals('Bearer ' . $TOKEN, $auth)) { http_response_code(401); exit('{"ok":false}'); }
$in = json_decode(file_get_contents('php://input'), true);
$to = trim($in['to'][0] ?? ($in['to'] ?? ''));
$subject = trim((string)($in['subject'] ?? ''));
$html = (string)($in['html'] ?? '');
if (!filter_var($to, FILTER_VALIDATE_EMAIL) || $subject === '' || $html === '' || strlen($subject) > 200 || strlen($html) > 20000) {
  http_response_code(400); exit('{"ok":false}');
}
$subject = str_replace(["\r", "\n"], ' ', $subject);
// Remitente pedido: «Nombre <cuenta@dominio>» o solo la cuenta. Solo vale si está en $PERMITIDAS; si no, se usa $FROM.
$pedido = (string)($in['from'] ?? '');
$addr = strtolower(trim(preg_match('/<([^>]+)>/', $pedido, $m) ? $m[1] : $pedido));
$from = in_array($addr, array_map('strtolower', $PERMITIDAS), true) ? $addr : $FROM;
$headers = "MIME-Version: 1.0\r\nContent-Type: text/html; charset=UTF-8\r\n"
         . 'From: ' . mb_encode_mimeheader($NAME) . " <$from>\r\nReply-To: $from\r\n";
$ok = mail($to, mb_encode_mimeheader($subject, 'UTF-8'), $html, $headers, "-f$from");
http_response_code($ok ? 200 : 500);
echo json_encode(['ok' => $ok]);

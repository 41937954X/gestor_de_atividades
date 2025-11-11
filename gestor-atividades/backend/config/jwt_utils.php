<?php
// backend/config/jwt_utils.php

// Define uma chave secreta forte. Em produção, use um método seguro para armazená-la (e.g., variáveis de ambiente).
if (!defined('SECRET_KEY')) {
    define('SECRET_KEY', 'sua_chave_secreta_muito_forte_aqui_12345!@#$');
}

function base64UrlEncode($data) {
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function base64UrlDecode($data) {
    return base64_decode(strtr($data, '-_', '+/'));
}

function create_jwt($payload, $secret = SECRET_KEY) {
    $header = json_encode(['typ' => 'JWT', 'alg' => 'HS256']);
    
    $base64UrlHeader  = base64UrlEncode($header);
    $base64UrlPayload = base64UrlEncode(json_encode($payload));
    
    $signature = hash_hmac('sha256', "$base64UrlHeader.$base64UrlPayload", $secret, true);
    $base64UrlSignature = base64UrlEncode($signature);
    
    return "$base64UrlHeader.$base64UrlPayload.$base64UrlSignature";
}

function validate_jwt($jwt, $secret = SECRET_KEY) {
    $parts = explode('.', $jwt);
    if (count($parts) !== 3) {
        return false;
    }
    
    list($headerEncoded, $payloadEncoded, $signatureEncoded) = $parts;
    
    $expectedSignature = hash_hmac('sha256', "$headerEncoded.$payloadEncoded", $secret, true);
    $base64UrlExpectedSignature = base64UrlEncode($expectedSignature);
    
    // Comparação segura de strings para evitar ataques de temporização
    if (!hash_equals($base64UrlExpectedSignature, $signatureEncoded)) {
        return false;
    }
    
    $decoded_payload = json_decode(base64UrlDecode($payloadEncoded), true);
    
    // Verifica se o token expirou
    if (isset($decoded_payload['exp']) && $decoded_payload['exp'] < time()) {
        return false;
    }
    
    return $decoded_payload;
}
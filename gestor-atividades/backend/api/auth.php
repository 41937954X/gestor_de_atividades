<?php
// backend/api/auth.php

// Mostrar erros durante desenvolvimento para fácil depuração
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Headers CORS para permitir requisições de outras origens
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST, GET, OPTIONS");
header("Access-Control-Max-Age: 3600");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");

// Lida com a requisição de pré-voo (preflight) do navegador
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

// Conexão com o banco de dados e inclusão das utilidades JWT
// O bloco try-catch agora capturará corretamente os erros da conexão
try {
    require_once "../config/database.php";
    require_once "../config/jwt_utils.php";

    $database = new Database();
    $conn = $database->getConnection();
} catch (PDOException $e) {
    http_response_code(500);
    // Retorna uma mensagem de erro detalhada da exceção
    echo json_encode(["message" => "Erro de conexão com o banco de dados: " . $e->getMessage()]);
    exit;
}

// Receber dados JSON do corpo da requisição
$data = json_decode(file_get_contents("php://input"));
$action = $_GET['action'] ?? '';

// ================= Registro =================
if ($action === "register") {
    if (!empty($data->username) && !empty($data->password) && !empty($data->first_name) && !empty($data->last_name) && !empty($data->birth_date)) {
        $username   = htmlspecialchars(strip_tags($data->username));
        $password   = password_hash($data->password, PASSWORD_BCRYPT);
        $first_name = htmlspecialchars(strip_tags($data->first_name));
        $last_name  = htmlspecialchars(strip_tags($data->last_name));
        $birth_date = htmlspecialchars(strip_tags($data->birth_date));

        // Checa se o usuário já existe
        $check = $conn->prepare("SELECT id FROM users WHERE username = :username");
        $check->bindParam(":username", $username);
        $check->execute();

        if ($check->rowCount() > 0) {
            http_response_code(409); // Conflict
            echo json_encode(["message" => "Usuário já existe."]);
            exit;
        }

        // Insere o novo usuário
        $sql = "INSERT INTO users (username, password, first_name, last_name, birth_date) 
                 VALUES (:username, :password, :first_name, :last_name, :birth_date)";
        $stmt = $conn->prepare($sql);
        $stmt->bindParam(":username", $username);
        $stmt->bindParam(":password", $password);
        $stmt->bindParam(":first_name", $first_name);
        $stmt->bindParam(":last_name", $last_name);
        $stmt->bindParam(":birth_date", $birth_date);

        if ($stmt->execute()) {
            http_response_code(201); // Created
            echo json_encode(["message" => "Usuário registrado com sucesso."]);
        } else {
            http_response_code(500); // Internal Server Error
            echo json_encode(["message" => "Erro ao registrar usuário."]);
        }
    } else {
        http_response_code(400); // Bad Request
        echo json_encode(["message" => "Dados incompletos."]);
    }
}

// ================= Login =================
elseif ($action === "login") {
    // Verifica se os dados JSON são válidos antes de prosseguir
    if ($data === null || empty($data->username) || empty($data->password)) {
        http_response_code(400); // Bad Request
        echo json_encode(["message" => "Dados incompletos ou formato JSON inválido."]);
        exit;
    }

    $username = htmlspecialchars(strip_tags($data->username));
    $password = $data->password;

    // Busca o usuário no banco de dados
    $sql = "SELECT * FROM users WHERE username = :username LIMIT 1";
    $stmt = $conn->prepare($sql);
    $stmt->bindParam(":username", $username);
    $stmt->execute();

    if ($stmt->rowCount() > 0) {
        $row = $stmt->fetch(PDO::FETCH_ASSOC);

        // Verifica a senha com o hash seguro
        if (password_verify($password, $row['password'])) {
            // Cria o payload para o JWT
            $payload = [
                "id" => $row['id'],
                "username" => $row['username'],
                "iat" => time(),
                "exp" => time() + (60 * 60) // Token expira em 1 hora
            ];

            $jwt = create_jwt($payload);

            http_response_code(200); // OK
            echo json_encode([
                "message" => "Login bem-sucedido.",
                "jwt" => $jwt
            ]);
        } else {
            http_response_code(401); // Unauthorized
            echo json_encode(["message" => "Senha incorreta."]);
        }
    } else {
        http_response_code(404); // Not Found
        echo json_encode(["message" => "Usuário não encontrado."]);
    }
}

// ================= Ação inválida =================
else {
    http_response_code(400); // Bad Request
    echo json_encode(["message" => "Ação inválida. Use ?action=login ou ?action=register"]);
}
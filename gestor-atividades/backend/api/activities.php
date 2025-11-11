<?php
// backend/api/activities.php

// Mostrar erros durante desenvolvimento para fácil depuração
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Headers CORS para permitir requisições de outras origens
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST, GET, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");

// Lida com a requisição de pré-voo (preflight) do navegador
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

// Conexão com o banco de dados e inclusão das utilidades JWT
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

// Autenticação JWT
$headers = getallheaders();
$authHeader = $headers['Authorization'] ?? '';

// Regex para extrair o token do cabeçalho "Bearer <token>"
if (!preg_match('/Bearer\s(\S+)/', $authHeader, $matches)) {
    http_response_code(401);
    echo json_encode(["message" => "Token não fornecido"]);
    exit;
}

$jwt = $matches[1];
$payload = validate_jwt($jwt); // Usar a função do jwt_utils.php

if (!$payload) {
    http_response_code(401);
    echo json_encode(["message" => "Token inválido ou expirado"]);
    exit;
}

$userId = $payload['id'];
// Para PUT e POST, os dados vêm no corpo JSON
$data = json_decode(file_get_contents("php://input"));

// ================== CRUD ==================
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    // Listar atividades do usuário
    $stmt = $conn->prepare("SELECT * FROM activities WHERE user_id = :user_id ORDER BY due_date ASC");
    $stmt->bindParam(":user_id", $userId);
    $stmt->execute();
    $activities = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo json_encode($activities);

}  elseif ($method === 'POST') {
    // Criar nova atividade
    $data = json_decode(file_get_contents("php://input"));
    
    if ($data && !empty($data->title) && !empty($data->due_date)) {
        $raw_status = $data->status ?? 'pendente'; 
        
        $sql = "INSERT INTO activities (user_id, title, description, due_date, status) 
                VALUES (:user_id, :title, :description, :due_date, :status)";
        
        $stmt = $conn->prepare($sql);
        
        $title = htmlspecialchars(strip_tags($data->title));
        $description = htmlspecialchars(strip_tags($data->description ?? ''));
       $due_date = null;
         if (!empty($data->due_date)) {
             $due_date = date('Y-m-d', strtotime($data->due_date));
            }
         $status = htmlspecialchars(strip_tags($raw_status));

        
        // Agora sanitizamos o status padronizado
        $status = htmlspecialchars(strip_tags($raw_status));

        $stmt->bindParam(":user_id", $userId);
        $stmt->bindParam(":title", $title);
        $stmt->bindParam(":description", $description);
        $stmt->bindParam(":due_date", $due_date);
        $stmt->bindParam(":status", $status); // Use a variável $status padronizada
        
        if ($stmt->execute()) {
            http_response_code(201);
            echo json_encode(["message" => "Atividade criada com sucesso!", "id" => $conn->lastInsertId()]);
        } else {
            http_response_code(500);
            echo json_encode(["message" => "Erro ao criar a atividade no banco de dados."]);
        }
    } else {
        http_response_code(400);
        // A mensagem agora reflete que Status não é mais obrigatório na criação
        echo json_encode(["message" => "Dados incompletos. Título e data são obrigatórios."]);
    }

}

elseif ($method === 'PUT') {
    // Editar atividade
    if ($data && !empty($data->id)) {
        $sql = "UPDATE activities SET ";
        $params = [':id' => $data->id, ':user_id' => $userId];
        $updates = [];

        if (isset($data->title)) {
            $updates[] = "title=:title";
            $params[':title'] = htmlspecialchars(strip_tags($data->title));
        }
        if (isset($data->description)) {
            $updates[] = "description=:description";
            $params[':description'] = htmlspecialchars(strip_tags($data->description));
        }
        if (isset($data->due_date)) {
            $updates[] = "due_date=:due_date";
            $params[':due_date'] = date('Y-m-d', strtotime($data->due_date));
}

        if (isset($data->status)) {
            $valid_statuses = ['pendente', 'em andamento', 'concluída'];
            $received_status = strtolower($data->status); // Normaliza para minúsculas
            if (!in_array($data->status, $valid_statuses)) {
                http_response_code(400);
                echo json_encode(["message" => "Status inválido."]);
                exit;
            }
            $updates[] = "status=:status";
            $params[':status'] = $data->status;
        }

        if (empty($updates)) {
            http_response_code(400);
            echo json_encode(["message" => "Dados incompletos"]);
            exit;
        }

        $sql .= implode(", ", $updates);
        $sql .= " WHERE id=:id AND user_id=:user_id";

        $stmt = $conn->prepare($sql);
        
        foreach ($params as $key => &$val) {
            $stmt->bindParam($key, $val);
        }
        
        if ($stmt->execute()) {
            if ($stmt->rowCount() > 0) {
                echo json_encode(["message" => "Atividade atualizada com sucesso"]);
            } else {
                http_response_code(404);
                echo json_encode(["message" => "Atividade não encontrada ou você não tem permissão para editá-la."]);
            }
        } else {
            http_response_code(500);
            echo json_encode(["message" => "Erro ao atualizar atividade"]);
        }
    } else {
        http_response_code(400);
        echo json_encode(["message" => "Dados incompletos"]);
    }

} elseif ($method === 'DELETE') {
    // Deletar atividade (simplificado para usar apenas o parâmetro GET)
    $activityIdToDelete = $_GET['id'] ?? null;
    
    if (!empty($activityIdToDelete)) {
        $stmt = $conn->prepare("DELETE FROM activities WHERE id=:id AND user_id=:user_id");
        $stmt->bindParam(":id", $activityIdToDelete);
        $stmt->bindParam(":user_id", $userId);
        
        if ($stmt->execute()) {
            if ($stmt->rowCount() > 0) {
                echo json_encode(["message" => "Atividade deletada com sucesso"]);
            } else {
                http_response_code(404);
                echo json_encode(["message" => "Atividade não encontrada ou você não tem permissão para deletá-la."]);
            }
        } else {
            http_response_code(500);
            echo json_encode(["message" => "Erro ao deletar atividade"]);
        }
    } else {
        http_response_code(400);
        echo json_encode(["message" => "ID da atividade necessário"]);
    }

} else {
    http_response_code(405);
    echo json_encode(["message" => "Método não permitido"]);
}
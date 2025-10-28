<?php
header("Content-Type: application/json");
require_once "config.php"; // creates $conn

$required = ["file_name","x","y","R","G","B","T"];
foreach ($required as $f) {
  if (!isset($_POST[$f])) {
    echo json_encode(["ok"=>false,"error"=>"Missing parameter: $f"]); exit;
  }
}

$file = $_POST['file_name'];
$x = (int)$_POST['x'];
$y = (int)$_POST['y'];
$R = (int)$_POST['R'];
$G = (int)$_POST['G'];
$B = (int)$_POST['B'];
$T = $_POST['T'];

$stmt = $conn->prepare("INSERT INTO image_regions (file_name, x, y, R, G, B, T) VALUES (?, ?, ?, ?, ?, ?, ?)");
if (!$stmt) { echo json_encode(["ok"=>false,"error"=>$conn->error]); exit; }

$stmt->bind_param("siiiiss", $file, $x, $y, $R, $G, $B, $T);
if ($stmt->execute()) {
  echo json_encode(["ok"=>true, "insert_id"=>$stmt->insert_id]);
} else {
  echo json_encode(["ok"=>false, "error"=>$stmt->error]);
}
$stmt->close();
$conn->close();

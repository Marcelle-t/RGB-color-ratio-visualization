<?php
$DB_HOST = "imc.kean.edu";
$DB_USER = "tamegnom";
$DB_PASS = "1184222";
$DB_NAME = "2025F_tamegnom";

$conn = new mysqli($DB_HOST, $DB_USER, $DB_PASS, $DB_NAME);
if ($conn->connect_error) {
  echo json_encode(["ok"=>false, "error"=>"DB Connection Failed: ".$conn->connect_error]);
  exit;
}
$conn->set_charset('utf8mb4');

#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

DB_PATH="/tmp/opencode/demo-p2.db"
rm -f "$DB_PATH"

echo "==> 1. Migrações em banco vazio"
DB_PATH="$DB_PATH" npm run migration:run

echo "==> 2. Seed (dados de exemplo)"
DB_PATH="$DB_PATH" npm run seed 2>/dev/null || echo "(seed não configurado ou falhou - pulando)"

echo "==> 3. Subir API em segundo plano"
DB_PATH="$DB_PATH" PORT=3001 npm run start > /tmp/opencode/api.log 2>&1 &
API_PID=$!
sleep 6

limpar() { kill "$API_PID" 2>/dev/null || true; }
trap limpar EXIT

BASE="http://localhost:3001/api"
COOKIE_JAR="/tmp/opencode/demo-p2-cookies.txt"
rm -f "$COOKIE_JAR"

echo "==> 4. Login (obter cookie de sessao)"
LOGIN=$(curl -s -c "$COOKIE_JAR" -X POST "$BASE/sessao" \
  -H "Content-Type: application/json" \
  -d '{"email":"ana@prefeitura.gov.br","senha":"senha123"}')
echo "$LOGIN"

echo "==> 5. Criar denúncia (POST 201) — autenticado via cookie"
CRIADO=$(curl -s -b "$COOKIE_JAR" -X POST "$BASE/denuncias" \
  -H "Content-Type: application/json" \
  -d '{"titulo":"Buraco na Avenida Central","descricao":"Buraco grande próximo à esquina com a Rua das Flores","categoria":"buraco","latitude":-8.9016,"longitude":-36.4926}')
echo "$CRIADO"

echo "==> 6. Detalhar denúncia (GET 200)"
ID=$(echo "$CRIADO" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
if [ -n "$ID" ]; then
  curl -s -b "$COOKIE_JAR" "$BASE/denuncias/$ID" | python3 -m json.tool 2>/dev/null || curl -s -b "$COOKIE_JAR" "$BASE/denuncias/$ID"
fi

echo "==> 7. Requisição inválida (título curto -> 400)"
curl -s -b "$COOKIE_JAR" -o /dev/null -w "Status POST inválido: %{http_code}\n" -X POST "$BASE/denuncias" \
  -H "Content-Type: application/json" \
  -d '{"titulo":"X","descricao":"Desc","categoria":"lixo","latitude":-8.9,"longitude":-36.4}'

echo "==> 8. Exclusão física de anexo (DELETE 204)"
# Tenta excluir anexo inexistente apenas para verificar o contrato de 404/204 do endpoint
curl -s -b "$COOKIE_JAR" -o /dev/null -w "Status DELETE anexo: %{http_code}\n" -X DELETE "$BASE/denuncias/${ID:-00000000-0000-0000-0000-000000000000}/anexos/00000000-0000-0000-0000-000000000000" || true

echo "==> 9. Acesso sem sessao deve falhar (401)"
curl -s -o /dev/null -w "Status sem sessao: %{http_code}\n" "$BASE/denuncias" || true

echo "==> Fim. Banco de teste: $DB_PATH"

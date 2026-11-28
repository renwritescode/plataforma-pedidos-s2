#!/usr/bin/env bash
# Comprueba Node, Docker, Git y los puertos 3000, 3001 y 50051.
set -euo pipefail
cd "$(dirname "$0")/.."

fallos=0
comprobar() {
  local nombre="$1" comando="$2"
  if command -v "$comando" >/dev/null 2>&1; then
    printf 'OK   %-18s %s\n' "$nombre" "$($comando --version 2>/dev/null | head -1)"
  else
    printf 'FALTA %-17s %s\n' "$nombre" "$comando no esta instalado"
    fallos=$((fallos + 1))
  fi
}

comprobar "Node.js" node
comprobar "npm" npm
comprobar "Docker" docker
comprobar "Git" git

if command -v docker >/dev/null 2>&1; then
  if docker info >/dev/null 2>&1; then
    echo "OK   Docker daemon    en ejecucion"
  else
    echo "FALTA Docker daemon   inicia Docker Desktop o colima start"
    fallos=$((fallos + 1))
  fi
fi

echo
echo "Puertos que deben estar libres: 3000 (Pedidos), 3001 (Inventario HTTP) y 50051 (Inventario gRPC)."
for puerto in 3000 3001 50051; do
  if lsof -nP -iTCP:"$puerto" -sTCP:LISTEN >/dev/null 2>&1; then
    echo "OCUPADO $puerto"
    fallos=$((fallos + 1))
  else
    echo "LIBRE   $puerto"
  fi
done

if [ "$fallos" -gt 0 ]; then
  echo
  echo "Resuelve los puntos marcados antes de continuar."
  exit 1
fi
echo
echo "Entorno listo."

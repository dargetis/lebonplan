#!/bin/sh
set -e

# Script générique pour créer une base de données PostgreSQL si elle n'existe pas
# Utilisé par les services utilisant Drizzle ORM

if [ -z "$POSTGRES_DATABASE_URL" ]; then
  echo "[ERROR] POSTGRES_DATABASE_URL n'est pas défini"
  exit 1
fi

# Parser l'URL PostgreSQL pour extraire les informations
# Format: postgresql://user:password@host:port/database?schema=...
# On extrait le nom de la base de données (avant le ?)

# Extraire les parties de l'URL
FULL_URL=$(echo "$POSTGRES_DATABASE_URL" | sed 's|postgresql://||' | sed 's|postgres://||')
CREDENTIALS=$(echo "$FULL_URL" | cut -d'@' -f1)
HOST_PORT_DB=$(echo "$FULL_URL" | cut -d'@' -f2)

# Extraire user et password
DB_USER=$(echo "$CREDENTIALS" | cut -d':' -f1)
DB_PASSWORD=$(echo "$CREDENTIALS" | cut -d':' -f2)

# Extraire host, port et database
HOST_PORT=$(echo "$HOST_PORT_DB" | cut -d'/' -f1)
DB_NAME=$(echo "$HOST_PORT_DB" | cut -d'/' -f2 | cut -d'?' -f1)
DB_HOST=$(echo "$HOST_PORT" | cut -d':' -f1)
DB_PORT=$(echo "$HOST_PORT" | cut -d':' -f2)

# Utiliser les valeurs par défaut si non définies
DB_HOST=${DB_HOST:-localhost}
DB_PORT=${DB_PORT:-5432}

echo "[INFO] Initialisation de la base de données PostgreSQL"
echo "[INFO] Host: $DB_HOST"
echo "[INFO] Port: $DB_PORT"
echo "[INFO] User: $DB_USER"
echo "[INFO] Database: $DB_NAME"

# Attendre que PostgreSQL soit disponible
echo "[INFO] Attente de la disponibilité de PostgreSQL..."
attempts=0
max_attempts=30

while [ $attempts -lt $max_attempts ]; do
  if PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d postgres -c '\q' >/dev/null 2>&1; then
    break
  fi
  attempts=$((attempts + 1))
  echo "[INFO] PostgreSQL n'est pas encore disponible, attente de 2 secondes... (tentative $attempts/$max_attempts)"
  sleep 2
done

if [ $attempts -eq $max_attempts ]; then
  echo "[ERROR] PostgreSQL n'est pas disponible après $max_attempts tentatives"
  exit 1
fi

echo "[INFO] PostgreSQL est disponible"

# Créer la base de données si elle n'existe pas
echo "[INFO] Vérification de l'existence de la base de données '$DB_NAME'..."
DB_EXISTS=$(PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='$DB_NAME'" 2>/dev/null || echo "0")

if [ "$DB_EXISTS" = "1" ]; then
  echo "[INFO] La base de données '$DB_NAME' existe déjà"
else
  echo "[INFO] Création de la base de données '$DB_NAME'..."
  if PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d postgres -c "CREATE DATABASE \"$DB_NAME\";" >/dev/null 2>&1; then
    echo "[INFO] Base de données '$DB_NAME' créée avec succès"
  else
    echo "[WARNING] Erreur lors de la création de la base de données (peut-être qu'elle existe déjà)"
    # Vérifier à nouveau si elle existe maintenant
    DB_EXISTS=$(PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='$DB_NAME'" 2>/dev/null || echo "0")
    if [ "$DB_EXISTS" = "1" ]; then
      echo "[INFO] La base de données '$DB_NAME' existe maintenant"
    else
      echo "[ERROR] Impossible de créer la base de données '$DB_NAME'"
      exit 1
    fi
  fi
fi

echo "[INFO] Initialisation de la base de données terminée"



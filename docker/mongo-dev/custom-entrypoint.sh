#!/bin/bash
set -e

# Generate keyFile if not exists
KEYFILE=/data/pki/mongo-keyfile.key
if [ ! -f "$KEYFILE" ]; then
  echo "[INFO] Creating keyFile"
  openssl rand -base64 756 >"$KEYFILE"
  chmod 400 "$KEYFILE"
  chown mongodb:mongodb "$KEYFILE"
fi

# Start replica set initializer in background
(
  echo "[INFO] Waiting for MongoDB to accept connections..."
  until mongosh -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --eval "db.adminCommand('ping')" >/dev/null 2>&1; do
    sleep 2
  done

  echo "[INFO] Attempting replica set initiation..."
  mongosh -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --eval '
    try {
      rs.status()
    } catch (e) {
      rs.initiate({
        _id: "rs0",
        members: [{ _id: 0, host: "mongodb" }]
      });
    }'
) &

# Run official entrypoint with replSet and keyFile
exec docker-entrypoint.sh mongod --replSet rs0 --keyFile "$KEYFILE" --bind_ip_all

# dos2unix ./docker/mongo-dev/custom-entrypoint.sh

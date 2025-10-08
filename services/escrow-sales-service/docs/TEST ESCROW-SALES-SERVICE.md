ssh root@31.207.37.183

# 1. Nettoyer si ancien réseau ou conteneurs existent déjà
docker rm -f escrow-sales-test pg-test || true
docker network rm escrow-test-net || true

# 2. Créer le réseau Docker privé
docker network create escrow-test-net

# 3. Lancer Postgres (conteneur détaché, sans port exposé)
docker run -d --name pg-test \
  --network escrow-test-net \
  -e POSTGRES_PASSWORD=secretpwd \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_DB=testdb \
  postgres:15

# 5. Build du service (depuis le dossier root du repo sur le VPS)
cd ~/lebonplan
docker build -f services/escrow-sales-service/Dockerfile . -t escrow-sales-service:test

# 6. Lancer le service connecté à la BDD
docker run -d --name escrow-sales-test \
  --network escrow-test-net \
  -e POSTGRES_DATABASE_URL="postgresql://postgres:secretpwd@pg-test:5432/testdb" \
  -p 3010:3000 \
  escrow-sales-service:test

# 7. Suivre les logs pour vérifier le démarrage
docker logs -f escrow-sales-test

## Nettoyage

# 1. Arrêter et supprimer les conteneurs
docker rm -f escrow-sales-test pg-test

# 2. Supprimer le réseau Docker
docker network rm escrow-test-net

# 3. (Facultatif) Supprimer l’image de test
docker rmi escrow-sales-service:test

docker run --rm -it escrow-sales-service:test sh
## Connexion à MongoDB en développement sous Windows avec Replica Set

### Contexte

Pour faire fonctionner MongoDB en mode **Replica Set** dans un environnement Docker sous Windows, et permettre à Prisma ainsi qu’à mongo-express de se connecter correctement, il y a quelques particularités de configuration à prendre en compte.

### Problème rencontré

Lors de l'initialisation du Replica Set, MongoDB utilise un nom d’hôte (hostname) spécifique, par exemple `mongodb`.

* Prisma, qui tourne en local (hors Docker), essaie de se connecter à `127.0.0.1` (localhost).
* MongoDB dans Docker est configuré avec le hostname `mongodb` dans le Replica Set.
* mongo-express, qui tourne dans Docker sur le même réseau que MongoDB, doit utiliser ce hostname `mongodb` pour se connecter.

**Problème:**

* Prisma ne peut pas résoudre `mongodb` car ce hostname n'existe pas dans la résolution DNS de Windows.
* Mongo-express ne peut pas se connecter via `localhost` car `localhost` dans Docker ne désigne pas la machine hôte, mais le container lui-même.

### Solution appliquée

1. **Modification du fichier hosts Windows**
   Ajouter la ligne suivante dans le fichier `C:\Windows\System32\drivers\etc\hosts` (avec droits administrateurs) :

   ```
   127.0.0.1 mongodb
   ```

   Cela permet à ta machine Windows de résoudre le hostname `mongodb` en local vers `127.0.0.1`.

2. **Utilisation des bons hostnames dans les connexions**

   * Dans ta config Prisma (ou microservices locaux hors Docker), utiliser :

     ```
     mongodb://admin:secret@mongodb:27017/announcements?authSource=admin&replicaSet=rs0
     ```

     **ou**

     ```
     mongodb://admin:secret@127.0.0.1:27017/announcements?authSource=admin&replicaSet=rs0
     ```

     selon que tu veuilles te connecter via `mongodb` (après modification du hosts) ou `localhost`.

   * Pour mongo-express dans Docker, utiliser impérativement le hostname `mongodb` (nom du container MongoDB dans docker-compose), car ils sont sur le même réseau Docker.

### Pourquoi cette config est nécessaire

* MongoDB Replica Set utilise le hostname défini dans la config pour la réplication.
* Tous les clients doivent pouvoir résoudre ce hostname.
* Sous Docker, `mongodb` correspond au container MongoDB sur le réseau Docker.
* Sur la machine hôte, il faut que `mongodb` pointe vers `localhost` pour que les clients hors Docker (ex: Prisma local) puissent s’y connecter.

### Résumé rapide

| Service                | Hostname dans la connexion MongoDB URI               |
| ---------------------- | ---------------------------------------------------- |
| Prisma (local)         | `mongodb` (avec entrée hosts Windows) ou `127.0.0.1` |
| mongo-express (Docker) | `mongodb` (nom du container Docker MongoDB)          |

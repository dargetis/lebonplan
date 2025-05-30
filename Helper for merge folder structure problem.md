mv services/announcements-service ./
mv services/users-service ./
mv services/notifications-service ./

git add .
git commit -m "Merged dev-feature-branch into restored structure"


mv announcements-service services/
mv users-service services/
mv notifications-service services/

git add .
git commit -m "Reapply folder reorganization after merging dev-feature-branch"

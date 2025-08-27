# Dette Technique : Redondance dans le Schéma delivery_steps

## Relations Polymorphes (Architecture Actuelle)

```sql
-- handler/recipient selon les commentaires du schéma :
handlerType + handlerId     -- SELLER/BUYER: User ID, TRANSPORTER: transporter.id, RELAY_POINT: relay_point.id  
recipientType + recipientId -- SELLER/BUYER: User ID, TRANSPORTER: transporter.id, RELAY_POINT: relay_point.id
```

## Champs Redondants

```sql
relayPointId: uuid('relay_point_id').references(() => relayPoints.id),
customLocation: text('custom_location'),
```

## Problème

**Cas RELAY_POINT** : 
- `recipientType = 'RELAY_POINT'` + `recipientId = relay_point.id` 
- **VS** `relayPointId = relay_point.id`
- → **Doublon** : même information stockée deux fois

**Cas CUSTOM_LOCATION** :
- Pas de `recipientType` pour adresses custom
- → `customLocation` nécessaire par défaut de l'enum

## Impact

- Duplication de données
- Validation complexe (quel champ fait autorité ?)  
- Confusion sur la source de vérité

## À Résoudre Après

Stabilisation des tests add-step d'abord.
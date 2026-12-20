# Collections et index MongoDB

Base : `smart_irrigation` (MongoDB local, accès via Mongoose).
Schéma visuel : `documentation/diagrammes/06-schema-collections-index.png`.

| Collection | Rôle | Champs principaux | Index |
|---|---|---|---|
| `users` | comptes ADMIN / USER | name, email, password (hash bcrypt, `select: false`), role, active, preferences | `{ email: 1 }` **unique** |
| `devices` | ESP32 déclarés | deviceId, name, status (online/offline), lastSeen | `{ deviceId: 1 }` **unique** |
| `parcels` | parcelles irriguées | name, deviceId, users[] (références), soilMin, soilMax, tempMax, mode, pump, gainPerMin | `{ deviceId: 1 }` **unique** · `{ users: 1 }` |
| `measurements` | télémétrie (**Time Series**) | timestamp (timeField), meta {deviceId, parcelId, source} (metaField), temperature, airHumidity, soilMoisture, soilRaw, pump, mode | `{ 'meta.parcelId': 1, timestamp: -1 }` · TTL 90 jours (`expireAfterSeconds`) |
| `commands` | commandes envoyées à l'ESP32 | commandId, parcelId, deviceId, userId, action, value, status (PENDING/OK/REJECTED/TIMEOUT), reason, ackAt | `{ commandId: 1 }` **unique** · `{ parcelId: 1, createdAt: -1 }` · `{ userId: 1, createdAt: -1 }` |
| `alerts` | alertes (sol sec, température, hors ligne) | parcelId, deviceId, type, message, status (OPEN/ACK/CLOSED), ackBy, closedAt | `{ parcelId: 1, status: 1, createdAt: -1 }` |
| `cycles` | journal des cycles d'irrigation | parcelId, deviceId, startedAt, endedAt, durationSec, mode, source | `{ parcelId: 1, startedAt: -1 }` |
| `auditlogs` | journal d'audit des actions sensibles | userId, email, action, target, details, ip, createdAt | `{ createdAt: -1 }` |

## Pourquoi ces index

- **Unicité** : `users.email`, `devices.deviceId`, `parcels.deviceId` (un ESP32 = une parcelle), `commands.commandId` (l'ack retrouve sa commande).
- **Index composé de `measurements`** `{ meta.parcelId, timestamp: -1 }` : toutes les lectures filtrent par parcelle puis par date (dernière mesure, historique par période). Le champ d'égalité est placé avant le champ de tri / plage (règle ESR : Equality, Sort, Range).
- **`parcels.users`** : un USER ne voit que ses parcelles (`find({ users: userId })`).
- **`alerts` `{ parcelId, status, createdAt }`** : liste des alertes ouvertes d'une parcelle, triées par date, et recherche de l'alerte ouverte à fermer.
- **`commands` / `cycles` / `auditlogs`** : listes triées par date (dernières commandes, derniers cycles, journal).

## Commandes utiles (mongosh)

```js
use smart_irrigation
db.getCollectionInfos({ name: 'measurements' })   // type: 'timeseries'
db.measurements.getIndexes()
db.parcels.getIndexes()
db.measurements.find({}).sort({ timestamp: -1 }).limit(5)
db.measurements.find({ 'meta.parcelId': ObjectId('...') }).sort({ timestamp: -1 }).explain('executionStats')
```

## Initialisation

`npm run seed` (dans `backend/`) exécute `database/seed.js` : il crée le **premier ADMIN** à partir de `SEED_ADMIN_*` du fichier `.env` (mot de passe haché avec bcrypt), l'équipement `esp32-irr-01` et la parcelle « Parcelle 1 ». C'est le seul moyen de créer un ADMIN sans être déjà ADMIN.

# Analyse de la persistance (MongoDB)

Projet : Smart Irrigation Management System — Sujet 01, Équipe B (team01).

## 1. Données à stocker

| Type de donnée | Volume | Accès |
|---|---|---|
| Mesures (température, humidité air, humidité sol) | élevé : 1 mesure / 2 s par ESP32 (≈ 43 000 / jour) | insertion continue, lecture par parcelle et par période |
| Utilisateurs, parcelles, équipements | faible | CRUD par l'ADMIN |
| Commandes, alertes, cycles, audit | moyen | insertion + listes triées par date |

## 2. Imbrication (embedding) ou référence (referencing)

| Relation | Choix | Justification |
|---|---|---|
| Parcelle → utilisateurs autorisés | **référence** (`parcels.users[]` = tableau d'ObjectId) | relation N-N, un utilisateur existe seul (login, profil), la liste par parcelle reste petite |
| Parcelle → ESP32 | **référence** par `deviceId` (unique) | l'ESP32 a son propre cycle de vie (statut en ligne, lastSeen) ; le topic MQTT et la télémétrie contiennent déjà ce `deviceId` |
| Mesure → parcelle / ESP32 / source | **imbriqué** dans `meta` | ces champs décrivent la série temporelle (metaField de la Time Series) ; ils sont copiés à l'insertion pour éviter une jointure à chaque lecture |
| Parcelle → mesures | **référence** (`meta.parcelId`), jamais un tableau dans la parcelle | croissance non bornée (limite 16 Mo d'un document) |
| Commande, alerte, cycle → parcelle / utilisateur | **référence** | collections indépendantes, listées et filtrées seules |
| Seuils de la parcelle (soilMin, soilMax, tempMax) | **imbriqué** dans `parcels` | lus à chaque mesure avec la parcelle, toujours ensemble |
| Préférences de l'utilisateur | **imbriqué** dans `users` | petit objet propre à l'utilisateur |

Règle suivie : on imbrique ce qui est petit, borné et lu ensemble ; on référence ce qui grossit sans limite ou qui a sa propre vie.

## 3. Collection standard ou Time Series

`measurements` est une **collection Time Series** :

```js
timeseries: { timeField: 'timestamp', metaField: 'meta', granularity: 'seconds' },
expireAfterSeconds: 60 * 60 * 24 * 90
```

- MongoDB regroupe en interne les mesures d'un même `meta` (même ESP32 / parcelle) dans des « buckets » compressés : moins d'espace disque et d'index qu'une collection standard avec un document par mesure.
- Les requêtes par plage de temps (`timestamp >= depuis`) et les agrégations par intervalle sont optimisées.
- `granularity: 'seconds'` correspond à la fréquence d'envoi (2 s).
- Les autres collections (users, parcels, commands…) sont des collections **standard** : documents modifiés (statut, ack, fermeture d'alerte), ce qu'une Time Series ne permet pas facilement.

## 4. Stratégie d'index composé

Index `{ 'meta.parcelId': 1, timestamp: -1 }` sur `measurements` :
- requête « dernière mesure » : `find({ 'meta.parcelId': id }).sort({ timestamp: -1 }).limit(1)` ;
- requête « historique » : `$match { 'meta.parcelId': id, timestamp: { $gte: depuis } }`.

Ordre des champs selon la règle **ESR** (Equality → Sort → Range) : l'égalité sur la parcelle d'abord, puis la date (tri et plage). Même logique pour `alerts { parcelId, status, createdAt }` et `commands { parcelId, createdAt }`. Le détail de tous les index est dans `collections-et-index.md`.

## 5. Pipelines d'agrégation

**Historique par période** (`GET /api/parcels/:id/history?period=5m|15m|1h|24h|7d|30d`, fichier `backend/src/controllers/dataController.js`) :

```js
[
  { $match: { 'meta.parcelId': parcelId, timestamp: { $gte: depuis } } },
  { $group: {
      _id: { $dateTrunc: { date: '$timestamp', unit: p.unit, binSize: p.bin } },
      temperature: { $avg: '$temperature' },
      airHumidity: { $avg: '$airHumidity' },
      soilMoisture: { $avg: '$soilMoisture' },
      n: { $sum: 1 },
      sources: { $addToSet: '$meta.source' } } },
  { $sort: { _id: 1 } },
  { $project: { _id: 0, time: '$_id', temperature: { $round: ['$temperature', 1] }, ... } }
]
```

| Période | Intervalle de regroupement |
|---|---|
| 5 min / 15 min | 5 s / 15 s |
| 1 h | 1 min |
| 24 h | 15 min |
| 7 j / 30 j | 1 h / 6 h |

Le regroupement limite le nombre de points envoyés au graphique (quelques centaines au maximum) quelle que soit la période. `sources` permet d'afficher « contient des données simulées ».

**Statistiques ADMIN** (`GET /api/admin/stats`, `adminController.js`) :
- `$match` + `$bucket` sur `soilMoisture` (tranches 0–25, 25–50, 50–75, 75–100 %) : répartition de l'humidité du sol sur 24 h ;
- `$group` par `meta.source` : nombre de mesures réelles / simulées ;
- `$group` par `status` sur `commands` : commandes OK / REJECTED / TIMEOUT ;
- `$match` + `$group` + `$lookup` + `$project` sur `cycles` : nombre de cycles et durée totale d'irrigation par parcelle.

## 6. Rétention et TTL

- `measurements` : suppression automatique après **90 jours** (`expireAfterSeconds`), géré par MongoDB, sans tâche planifiée. Avec 1 mesure / 2 s, cela garde au plus ≈ 3,9 millions de mesures par ESP32, compressées par la Time Series.
- `alerts`, `commands`, `cycles`, `auditlogs` : conservés (volume faible et valeur de traçabilité). Une TTL pourrait être ajoutée plus tard sur `commands` si le volume augmente.
- Les mots de passe ne sont jamais stockés en clair (hash bcrypt) et jamais renvoyés par l'API (`select: false` + suppression dans `toJSON`).

## 7. Validation avant écriture

- Télémétrie MQTT vérifiée par le backend avant insertion : `deviceId` (format), `timestamp` (date valide, moins de 24 h d'écart), `source` (`real` ou `simulated`), valeurs numériques dans leurs bornes. Une mesure invalide est rejetée et journalisée.
- Corps des requêtes REST validés par `express-validator` (400 sinon), schémas Mongoose (types, `enum`, `required`, `unique`).

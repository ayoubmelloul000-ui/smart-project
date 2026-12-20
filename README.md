# Smart Irrigation Management System — Mini-projet IoT ESP32

**Sujet 01 · Équipe B** · Développement d'application IoT (IDAI)
Binôme : **Abdelouahid Senhaji** · **Ayoub Melloul**

Gestion d'irrigation connectée : mesure de l'humidité du sol et de la température, seuils par parcelle, modes automatique et manuel, journal des cycles d'irrigation, et une LED qui représente la pompe. Valeur ajoutée : estimation de la durée d'irrigation et recommandation.

> README en cours de rédaction : il sera complété à chaque jalon (installation, lancement, captures, liens).

## Architecture

```
[ESP32 + DHT11 + capteur de sol + LED pompe] ⇄ MQTT/TLS 8883 ⇄ [Broker EMQX]
        ⇄ [Backend Node.js / Express + MQTT.js] ⇄ [MongoDB]
        ⇅ API REST + JWT / Socket.IO
  [Frontend React : PC + smartphone]
```

| Couche | Technologies |
|---|---|
| 1. Objet connecté | ESP32, DHT11, capteur d'humidité du sol, LED, Arduino IDE / C++ |
| 2. Communication | MQTT sur TLS (8883), télémétrie, commandes, Last Will |
| 3. Backend | Node.js, Express, MQTT.js, JWT, bcrypt |
| 4. Persistance | MongoDB (collection Time Series, index, agrégations) |
| 5. Frontend | React, Recharts, responsive |

## Structure du dépôt

```
smart-project/
├── esp32/          firmware (src/main.ino), config/, README.md
├── backend/        API Express (src/{config,models,controllers,routes,services,middleware,mqtt}), server.js
├── frontend/       application React (src/{components,pages,services,contexts})
├── database/       collections-et-index.md, seed.js, documentation.md
├── documentation/  rapports, diagrammes/, photos-prototype/, captures/, postman/
└── README.md
```

## Avancement

- [ ] Jalon 1 : firmware ESP32, topics MQTT/JSON, cas d'utilisation
- [ ] Jalon 2 : backend, base de données, documentation API (Postman)
- [ ] Jalon 3 : frontend React
- [ ] Jalon final : intégration, tests, boîtier, rapports, vidéo

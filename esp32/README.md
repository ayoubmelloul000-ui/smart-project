# ESP32 — Firmware Smart Irrigation (Sujet 01 · Équipe B · team01)

Couche 1 (objet connecté) : ESP32 DevKit V1 + DHT22 + capteur d'humidité du sol + LED « pompe » + LED « alerte ».
Arduino IDE 2 · C++ · Wi-Fi · MQTT sur TLS (port 8883, broker EMQX Serverless).

```
esp32/
├── src/main.ino               firmware
├── config/config.h            réglages (versionné)
├── config/secrets.example.h   modèle des secrets (versionné, sans valeurs)
├── config/secrets.h           secrets Wi-Fi / MQTT (NON versionné, .gitignore)
├── ouvrir-dans-arduino.bat    copie le sketch dans build/main/ et l'ouvre
└── README.md
```

## 1. Câblage

| Composant | Broche du composant | ESP32 |
|---|---|---|
| DHT22 | + / OUT / − | 3V3 / **GPIO 4 (D4)** / GND |
| Capteur d'humidité du sol | VCC / AO / GND | 3V3 / **GPIO 34 (D34)** / GND (DO non utilisée) |
| LED jaune « POMPE » | anode → résistance 220 Ω | **GPIO 18 (D18)**, cathode → GND |
| LED rouge « ALERTE » | anode → résistance 220 Ω | **GPIO 19 (D19)**, cathode → GND |

- Tout est en 3,3 V. GPIO 34 est une entrée ADC1, utilisable avec le Wi-Fi (les broches ADC2 ne le sont pas).
- La LED « POMPE » représente la pompe d'irrigation (allumée = pompe en marche). La LED « ALERTE » s'allume si la température dépasse `TEMP_MAX` ou si une mesure est rejetée.

## 2. Logiciels

- Cartes : **esp32 by Espressif Systems** · carte **ESP32 Dev Module** · 115200 bauds.
- Bibliothèques : **PubSubClient**, **ArduinoJson** v7, **DHT sensor library** (Adafruit) + Adafruit Unified Sensor.

## 3. Configuration

1. Copier `config/secrets.example.h` en `config/secrets.h` et remplir le Wi-Fi (2,4 GHz) et l'hôte, l'utilisateur et le mot de passe MQTT **de l'ESP32** (différents de ceux du backend).
2. `config/config.h` :

| Constante | Valeur | Rôle |
|---|---|---|
| `DEVICE_ID` | `esp32-irr-01` | identifiant de l'ESP32 |
| `SUJET` / `EQUIPE_TYPE` / `EQUIPE` | `01` / `B` / `team01` | préfixe des topics |
| `SIMULATION_MODE` | `false` | `true` = valeurs simulées, `source: "simulated"` |
| `PUBLISH_MS` | `2000` | période d'envoi de la télémétrie |
| `MESURE_MS` | `2000` | période de mesure |
| `SOIL_SEC` / `SOIL_HUMIDE` | `4095` / `1300` | étalonnage du capteur de sol (valeur brute sec / mouillé) |
| `SOL_MIN` / `SOL_MAX` / `TEMP_MAX` | 35 / 60 / 35 | seuils par défaut (remplacés par ceux de la parcelle envoyés par le backend) |
| `DESACTIVER_BROWNOUT` | `true` | évite les redémarrages en boucle quand l'alimentation USB est faible |

## 4. Téléverser

1. Double-cliquer sur `ouvrir-dans-arduino.bat` (Arduino IDE exige un dossier `main` : le script copie `src/main.ino`, `config/config.h` et `config/secrets.h` dans `build/main/`).
2. Carte **ESP32 Dev Module**, bon port COM, **Téléverser** (maintenir BOOT si « Connecting… » bloque).
3. Moniteur série à 115200 bauds : cause du dernier reset, connexion Wi-Fi / MQTT, une ligne par mesure.

## 5. Topics MQTT

Préfixe imposé `{P}` = `kit-esp32/01/B/team01`.

| Topic | Sens | QoS / retenu | Contenu |
|---|---|---|---|
| `{P}/telemetry` | ESP32 → backend | 0 / non | mesures toutes les 2 s (sert aussi de heartbeat) |
| `{P}/status` | ESP32 → backend | 1 / **oui** | `online` à la connexion, **`offline` = Last Will** |
| `{P}/command` | backend → ESP32 | abonnement QoS 1 | commandes PUMP, MODE, THRESHOLDS |
| `{P}/ack` | ESP32 → backend | 0 / non | résultat de chaque commande |

**Télémétrie**
```json
{"deviceId":"esp32-irr-01","timestamp":"2026-12-20T17:45:12Z","source":"real",
 "values":{"temperature":19.3,"airHumidity":63.4,"soilMoisture":23.1,"soilRaw":3441},
 "pump":"OFF","mode":"MANUAL"}
```

**Statut (Last Will, retenu)**
```json
{"deviceId":"esp32-irr-01","status":"offline"}
```

**Commandes**
```json
{"commandId":"<uuid>","deviceId":"esp32-irr-01","action":"PUMP","value":"ON"}
{"commandId":"<uuid>","deviceId":"esp32-irr-01","action":"MODE","value":"AUTO"}
{"commandId":"<uuid>","deviceId":"esp32-irr-01","action":"THRESHOLDS","soilMin":35,"soilMax":60}
```

**Acquittement**
```json
{"deviceId":"esp32-irr-01","commandId":"<uuid>","status":"OK","timestamp":"..."}
{"deviceId":"esp32-irr-01","commandId":"<uuid>","status":"REJECTED","reason":"MODE_AUTO_ACTIF","timestamp":"..."}
```

Raisons de refus (validation côté ESP32) : `PAYLOAD_TROP_GRAND` (> 300 octets), `JSON_INVALIDE`, `COMMANDID_INVALIDE` (vide ou > 40 caractères), `DEVICE_INCONNU`, `MODE_AUTO_ACTIF` (pompe pilotée seulement en MANUAL), `VALEUR_INVALIDE`, `SEUILS_INVALIDES` (0–100 et écart ≥ 5), `ACTION_INCONNUE`.

## 6. Logique embarquée

- **AUTO** : sol < `soilMin` → pompe ON ; sol > `soilMax` → pompe OFF. L'écart entre les deux seuils (hystérésis) évite les marches / arrêts rapides. La décision est locale : elle continue sans Wi-Fi.
- **MANUAL** : la pompe ne change que sur commande.
- Après chaque commande acceptée, une télémétrie est envoyée tout de suite pour que l'interface se mette à jour.

## 7. Robustesse

- Pas de `delay()` dans `loop()` : tout est cadencé avec `millis()`.
- Reconnexion Wi-Fi toutes les 10 s et MQTT non bloquante avec attente croissante (5 s → 60 s).
- Mesures filtrées : rejet des NaN, des valeurs hors bornes (−10 à 60 °C, 0 à 100 %) et des sauts de plus de 10 °C, puis moyenne mobile sur 5 mesures.
- Heure NTP : aucune mesure n'est publiée tant que l'heure n'est pas synchronisée (timestamp toujours valide).
- Cause du redémarrage affichée au démarrage (mise sous tension, brownout, watchdog…).

## 8. Sécurité

- Secrets uniquement dans `config/secrets.h` (ignoré par Git).
- Utilisateur MQTT propre à l'ESP32, distinct de celui du backend (deux utilisateurs EMQX).
- MQTT sur TLS (port 8883). Le firmware utilise `setInsecure()` : le trafic est chiffré mais le certificat du broker n'est pas vérifié ; la vérification avec le certificat CA d'EMQX (`setCACert`) est l'amélioration prévue.

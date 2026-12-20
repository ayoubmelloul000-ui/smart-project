# ESP32 — Firmware « Smart Irrigation » (Sujet 01 · Équipe B)

Couche 1 (objet connecté) : ESP32 DevKit V1 + DHT11 + capteur d'humidité du sol + LED « pompe » + LED « alerte ».
Arduino IDE 2 · C++ · Wi-Fi · MQTT sur TLS (port 8883).

```
esp32/
├── src/main.ino               ← firmware
├── config/config.h            ← réglages non secrets (versionné)
├── config/secrets.example.h   ← modèle des secrets (versionné, sans valeurs)
├── config/secrets.h           ← VOS secrets (NON versionné, .gitignore)
├── ouvrir-dans-arduino.bat    ← prépare le sketch pour Arduino IDE
└── README.md
```

## 1. Matériel et câblage

| Composant | Broche du composant | ESP32 |
|---|---|---|
| DHT11 (module 3 broches) | + / OUT (DATA) / − | 3V3 / **GPIO 4** / GND |
| Capteur d'humidité du sol | VCC / AOUT (A0) / GND | 3V3 / **GPIO 34** / GND (sortie DO non utilisée) |
| LED « POMPE » | anode → résistance 220 Ω | **GPIO 18** (cathode → GND) |
| LED « ALERTE » (optionnelle) | anode → résistance 220 Ω | **GPIO 19** (cathode → GND) |
| LED bleue intégrée | — | GPIO 2 (état de connexion) |

- DHT11 à 4 broches nu : ajouter une résistance de 10 kΩ entre VCC et DATA.
- Tout en **3,3 V** (jamais 5 V sur une GPIO). GPIO 34 = ADC1, entrée seule, utilisable avec le Wi-Fi.
- Sonde plantée dans un pot de terre, partie électronique au sec. Capteur résistif (fourche métallique) : pour limiter la corrosion, on peut relier son VCC à **GPIO 25** et mettre `SOIL_POWER_PIN 25` dans `config.h` : il n'est alors alimenté que pendant la mesure.

**Signification des LED**

| LED | État |
|---|---|
| POMPE (GPIO 18) | allumée = pompe en marche |
| ALERTE (GPIO 19) | sol sous le seuil, température trop haute, erreur DHT11 ou arrêt de sécurité |
| Bleue (GPIO 2) | clignote vite = pas de Wi-Fi · lentement = pas de MQTT · fixe = connecté |

## 2. Logiciels (Arduino IDE 2)

- Gestionnaire de cartes : **esp32 by Espressif Systems** (3.x) · Carte : **ESP32 Dev Module**.
- Bibliothèques : **PubSubClient** (Nick O'Leary), **ArduinoJson** v7 (Benoit Blanchon), **DHT sensor library** (Adafruit) + Adafruit Unified Sensor.

## 3. Configuration

1. Copier `config/secrets.example.h` en `config/secrets.h` et remplir : Wi-Fi (partage de connexion **2,4 GHz**), hôte EMQX, identifiant et mot de passe **de l'ESP32** (différents de ceux du backend).
2. Dans `config/config.h` : `TEAM_CODE` (topic `kit-esp32/01/B/<equipe>`), et si besoin `SIMULATION_MODE`, `USE_REAL_DHT`, `USE_REAL_SOIL`.

**Mode simulation (exigence du cahier des charges)** : `SIMULATION_MODE true` remplace toutes les mesures par un modèle (la terre sèche peu à peu et se recharge quand la pompe tourne). Chaque message porte alors `"source": "simulated"`, et le détail par grandeur est dans `"sources"`.

## 4. Compiler et téléverser

Arduino IDE exige que le fichier `main.ino` soit dans un dossier nommé `main`. Pour respecter la structure imposée du dépôt (`esp32/src/main.ino`) :

1. Double-cliquer sur **`ouvrir-dans-arduino.bat`**. Il copie `src/main.ino`, `config/config.h` et `config/secrets.h` dans `build/main/` (ignoré par Git) et ouvre le sketch.
2. Outils → Carte **ESP32 Dev Module**, bon port COM → **Téléverser** (maintenir **BOOT** si « Connecting… » reste bloqué).
3. Moniteur série à **115200 bauds**.

> Toujours modifier `src/main.ino` ou `config/*.h`, puis relancer le `.bat` : le dossier `build/` est écrasé à chaque fois.

## 5. Étalonnage du capteur de sol

Avec `SOIL_CALIBRATION_LOG true`, le moniteur affiche `[SOL] brut=… -> …%`.
1. Capteur dans la terre **sèche** (ou à l'air) → noter la valeur brute (élevée) → `SOIL_RAW_DRY`.
2. Arroser la terre (bien humide) → noter la valeur brute (plus basse) → `SOIL_RAW_WET`.
3. Relancer le `.bat` et téléverser. La formule accepte DRY > WET (capteur de sol) comme DRY < WET.

## 6. Contrat MQTT

Préfixe imposé : `kit-esp32/01/B/<equipe>` (noté `{P}`).

| Topic | Sens | Retenu | Contenu |
|---|---|---|---|
| `{P}/telemetry` | ESP32 → backend | non | mesures toutes les 10 s (sert aussi de heartbeat) |
| `{P}/command` | backend → ESP32 | non | `PUMP` ON/OFF (mode MANUAL), `MODE` AUTO/MANUAL |
| `{P}/ack` | ESP32 → backend | non | résultat de la commande : EXECUTED / REJECTED + raison |
| `{P}/event` | ESP32 → backend | non | PUMP_ON, PUMP_OFF, MODE_CHANGED, CONFIG_APPLIED, CONFIG_REJECTED, BOOT |
| `{P}/status` | ESP32 → backend | **oui** | ONLINE à la connexion · **OFFLINE = Last Will** |
| `{P}/config` | backend → ESP32 | **oui** | seuils et mode de la parcelle |

L'ESP32 s'abonne en QoS 1. PubSubClient ne publie qu'en QoS 0 : les événements produits hors ligne sont donc gardés en file d'attente (8 max) et rejoués à la reconnexion.

**Télémétrie**
```json
{"deviceId":"esp32-irr-01","timestamp":"2026-12-19T15:30:05Z","source":"real",
 "sources":{"temperature":"real","airHumidity":"real","soilMoisture":"real"},
 "soilMoisture":41.5,"temperature":24,"airHumidity":58,"soilRaw":1038,
 "pump":"OFF","mode":"AUTO","errors":[],"rssi":-61,"uptime":3605,"fw":"1.0.0"}
```
`timestamp` vaut `null` tant que l'heure NTP n'est pas synchronisée (le backend utilise alors l'heure de réception).

**Commande** (validée par l'ESP32 : identifiant 1 à 40 caractères, action et valeur dans les listes autorisées, durée entre 10 s et `maxPumpSec`)
```json
{"commandId":"cmd-001","action":"PUMP","value":"ON","durationSec":60}
{"commandId":"cmd-002","action":"MODE","value":"MANUAL"}
```
Raisons de refus possibles : `INVALID_JSON`, `INVALID_COMMAND_ID`, `INVALID_VALUE`, `UNKNOWN_ACTION`, `MODE_AUTO_ACTIVE`, `INVALID_DURATION`, `DURATION_OUT_OF_RANGE`, `PAYLOAD_TOO_LARGE`.

**Configuration** (retenue, publiée par le backend)
```json
{"soilMin":35,"soilMax":60,"tempMax":35,"maxPumpSec":600,"publishIntervalSec":10,"mode":"AUTO"}
```
Elle est refusée si `soilMax − soilMin < 5`, si une valeur sort de sa plage ou si un type est faux. Une configuration acceptée est mémorisée en NVS, donc la décision locale reste correcte après un redémarrage sans réseau.

## 7. Logique embarquée (Edge)

- **AUTO** : sol < `soilMin` → pompe ON ; sol ≥ `soilMax` → pompe OFF. La bande morte entre les deux (hystérésis) évite que la pompe oscille. La décision est prise **localement**, même sans Wi-Fi.
- **MANUAL** : la pompe n'obéit qu'aux commandes, avec une durée optionnelle (arrêt `TIMER`).
- **Sécurité** : arrêt forcé après `maxPumpSec`, puis mode AUTO suspendu 5 min et LED alerte allumée.
- **Changement de mode** : la pompe repart toujours arrêtée.

## 8. Robustesse (séances 4 et 5)

- Aucun `delay()` bloquant dans `loop()` : tout est cadencé par `millis()`.
- Reconnexion Wi-Fi puis MQTT non bloquante, avec backoff 5 s → 60 s.
- Mesures filtrées : rejet des NaN, des valeurs hors plage du DHT11 (0–50 °C) et des sauts brusques, puis moyenne mobile sur 5 échantillons. L'ADC du sol est suréchantillonné ×16.
- Erreur DHT11 après 5 lectures ratées : `errors: ["DHT_READ_ERROR"]` et LED alerte.
- Watchdog de 30 s sur `loop()`. La cause du redémarrage est affichée et publiée (`BOOT`, `resetReason`).
- Au démarrage, les GPIO sont mis dans un état sûr (pompe arrêtée).

## 9. Sécurité

- Secrets dans `config/secrets.h` (ignoré par Git) ; seul le modèle `secrets.example.h` est versionné.
- Identifiant MQTT propre à l'ESP32, distinct de celui du backend.
- MQTT sur TLS 8883. `MQTT_VERIFY_CERT 0` utilise `setInsecure()` : les échanges sont chiffrés mais l'identité du broker n'est pas vérifiée (risque d'attaque de l'homme du milieu). `MQTT_VERIFY_CERT 1` utilise `setCACert()` avec le certificat CA d'EMQX collé dans `secrets.h` : l'identité du broker est alors vérifiée.

## 10. Dépannage

| Symptôme | Piste |
|---|---|
| Wi-Fi ne se connecte pas | SSID / mot de passe exacts, partage en **2,4 GHz**, pas de caractères spéciaux |
| `rc=-2` | hôte ou port faux, pas d'Internet sur le partage, TLS (`MQTT_USE_TLS`) |
| `rc=4` / `rc=5` | identifiants MQTT faux / droits (Authorization EMQX) |
| `[CAPTEUR] ERREUR DHT11` | VCC en 3V3, GND, DATA sur GPIO 4, `DHT_TYPE DHT11` |
| `[SOL] brut=0` en permanence | câble S sur GPIO 34, capteur alimenté, terre trop sèche |
| Téléversement bloqué | maintenir BOOT, autre câble USB (données), fermer le moniteur série |

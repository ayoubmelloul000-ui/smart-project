# Journal des problèmes rencontrés et solutions

Projet : Smart Irrigation Management System (Sujet 01, Équipe B, team01)
Auteurs : Abdelouahid Senhaji, Ayoub Melloul

Ce journal est repris dans le rapport technique (section « Difficultés rencontrées »).

| # | Problème | Cause identifiée | Solution / décision | Preuve |
|---|---|---|---|---|
| 1 | HiveMQ Cloud n'est plus gratuit | Offre gratuite supprimée | Remplacé par **EMQX Serverless** (gratuit, TLS 8883, utilisateur/mot de passe). Plan B : Mosquitto local authentifié. Seul écart par rapport à l'énoncé. | captures/00-emqx-deployment.png |
| 2 | Configuration Git refusée (`git config --global user.<nom>`) | Mauvaise syntaxe de commande, collage corrompu dans le terminal MSYS2 | Utilisation de `cmd`, suppression de la clé erronée, `user.name` / `user.email` corrects, vérification avec `git config --global --list` | |
| 3 | Dépôt cloné au mauvais endroit | `cygpath` indisponible dans `cmd` | Dépôt utilisé depuis `C:\Users\<user>\smart-project`, accès dossier accordé | |
| 4 | Fichier `secrets.h.h` (double extension) | Windows masque les extensions | Fichier renommé en `secrets.h`, affichage des extensions activé | |
| 5 | MQTT `rc=4` (identifiants refusés) | Mot de passe EMQX de l'utilisateur ESP32 incorrect | Mot de passe réinitialisé dans EMQX et recopié dans `secrets.h` ; noms d'utilisateurs sensibles à la casse. Connexion réussie ensuite. | Moniteur série |
| 5b | Utilisateurs MQTT distincts | Exigence : identifiants différents ESP32 / backend | Deux utilisateurs EMQX : un pour l'ESP32, un pour le backend | captures/00-emqx-users.png |
| 6 | `T=nan`, `DHT_READ_ERROR`, `soilRaw 0`, aucune LED | Câblage : l'ESP32 est trop large pour la breadboard, une rangée de broches sans trous libres, alimentation 3V3/GND non reliée | Voir 7 et 8 | |
| 7 | Impossible d'enficher les fils sur la rangée de broches côté 3V3 | Géométrie de la carte sur la breadboard | Montage final sur **un seul côté** de l'ESP32 : D34 (AO sol), D33 (DHT11), D25 (LED pompe), D26 (LED alerte), GND ; capteurs alimentés par **D32** (GPIO à HIGH, < 20 mA) via `SENSOR_POWER_PIN`. Option prévue dans le firmware et la configuration. | photos-prototype/ |
| 8 | Capteur de sol : `brut=4095` fixe, puis valeurs instables | Faux contacts des fils (valeur saturée quand AO flotte), puis saturation normale d'un capteur résistif sec alimenté en 3,3 V | Fils remplacés et enfoncés à fond ; la valeur réagit bien à l'humidité (3114 → 2878 au toucher humide). Étalonnage : `SOIL_RAW_DRY=4095`, `SOIL_RAW_WET` à mesurer dans l'eau. | Moniteur série |
| 9 | Broche D23 / D35 choisie pour AO | D23 n'a pas d'ADC ; seules les broches ADC1 (32-39) fonctionnent avec le Wi-Fi (ADC2 inutilisable) | AO sur **D34** (ADC1, entrée seule) | |
| 10 | **DHT11 illisible** (`DHT_READ_ERROR`, température et humidité de l'air `null`) malgré : changement de broche (D4 puis D33), alimentation 3V3 puis GPIO, contrôle des étiquettes de broches, fils remplacés | Non résolu après tous les essais : module probablement défectueux ou défaut de contact interne | **Décision : température et humidité de l'air en mode simulation** (`USE_REAL_DHT false`). Chaque mesure est marquée `source: "simulated"` dans le JSON (champ `sources.temperature`, `sources.airHumidity`) et affichée comme telle dans l'interface, conformément à l'énoncé. Humidité du sol et LED restent **réelles**. Le DHT11 pourra être remis en réel en repassant `USE_REAL_DHT` à `true`. | Moniteur série |
| 11 | Compilation du firmware non vérifiée avec la vraie chaîne Arduino pendant le développement | Réseau limité de l'environnement de développement | Contrôle de syntaxe avec des en-têtes factices (3 variantes), puis compilation et téléversement réels dans Arduino IDE par l'équipe | |
| 12 | Tests backend impossibles avec une base temporaire | Téléchargement de MongoDB refusé par le proxy | Tests sans base (santé, validation 400, JSON invalide, 401) puis tests complets avec MongoDB local sur le PC de l'équipe | |
| 13 | Faute dans un import (`dataController`) | Erreur de frappe sur le chemin du service de statistiques | Corrigé : `require('../services/statsService')` | |
| 14 | Décision n° 10 remplacée | Nouveau capteur disponible | Le DHT11 défectueux est remplacé par un **DHT22** sur GPIO 4 : température et humidité de l'air sont de nouveau **réelles** (`source: "real"`). Montage refait de zéro, plus simple : DHT22 D4, sol AO D34, LED pompe D18, LED alerte D19, tout en 3V3. | Moniteur série, captures/02-mqtt-telemetry.png |
| 15 | L'ESP32 redémarre en boucle dès la connexion Wi-Fi | Chute de tension (brownout) : pic de courant du Wi-Fi avec une alimentation USB faible | Cause du reset affichée au démarrage (`esp_reset_reason`) ; puissance d'émission Wi-Fi réduite (`WIFI_POWER_8_5dBm`) ; détection de brownout désactivable (`DESACTIVER_BROWNOUT`) ; câble USB plus court / port USB direct. | Moniteur série |
| 16 | Humidité du sol bloquée à 0 % (`brut=4095`) | Fil AO mal enfoncé (entrée flottante = saturation) | Fil remplacé ; étalonnage final `SOIL_SEC=4095`, `SOIL_HUMIDE=1300` (sonde dans l'eau ≈ 1300). | Moniteur série |
| 17 | L'ESP32 n'envoie rien alors que le code compile | Ancien sketch ouvert dans Arduino IDE / `secrets.h` non copié dans `build/main` | Toujours passer par `ouvrir-dans-arduino.bat`, qui copie `main.ino`, `config.h` et `secrets.h` dans `build/main` avant d'ouvrir le sketch. | |
| 18 | Collection Runner Postman : « Empty request URL » | Bug du mode « Local » de Postman 12 | Passage en vue Cloud, réimport de la collection et de l'environnement. | captures/11-postman-runner.png |
| 19 | Toutes les requêtes Postman en 404 (`/api%0A/...`) | Saut de ligne invisible à la fin de la variable `baseUrl` | Variable retapée (`http://localhost:3000/api`). | |
| 20 | Test Postman « pas de mot de passe » en échec : un hash bcrypt apparaissait dans `GET /api/users` | Ancien document utilisateur d'une version précédente avec un champ `passwordHash` | `toJSON` supprime aussi `passwordHash` ; base de développement supprimée puis recréée par `npm run seed`. Résultat : **69/69 tests réussis**. | captures/11-postman-runner.png |
| 21 | Postman ne propose plus « Publish documentation » (bouton Share payant) | Changement de l'offre gratuite de Postman | Création d'un **workspace public** contenant uniquement la collection (sans l'environnement ni mot de passe) : le lien est consultable sans compte. | captures/10-postman-documentation-publique.png |
| 22 | Historique trop lent à se mettre à jour pour la démonstration | Télémétrie toutes les 10 s, rafraîchissement 5 s / 30 s | Télémétrie toutes les 2 s, tableau de bord rafraîchi toutes les 2 s, historique toutes les 3 s, nouvelles périodes 5 min et 15 min (axe en secondes, regroupement `$dateTrunc` par 5 s / 15 s). Limite de requêtes générale portée à 600 / min. | |

## Enseignements
- Vérifier le câblage capteur par capteur (sol seul, puis DHT11, puis LED) avant de chercher une cause logicielle.
- Prévoir dans la configuration des options de repli (broche d'alimentation, mode simulé par capteur) : elles ont permis de continuer sans bloquer le projet.
- Un fil Dupont qui semble correct peut être coupé à l'intérieur : tester avec un autre fil.

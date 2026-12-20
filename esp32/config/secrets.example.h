#pragma once
/* ==========================================================================
 *  secrets.example.h — MODÈLE (versionné, sans valeurs réelles)
 *
 *  1. Copiez ce fichier en  secrets.h  (dans le même dossier config/).
 *  2. Remplissez vos valeurs.
 *  secrets.h est dans .gitignore : il ne doit JAMAIS être poussé sur GitHub.
 * ========================================================================== */

// ---------- Wi-Fi (partage de connexion du téléphone, bande 2,4 GHz) ----------
#define WIFI_SSID      "NOM_DU_PARTAGE"
#define WIFI_PASSWORD  "MOT_DE_PASSE"

// ---------- Broker MQTT (EMQX Serverless) ----------
#define MQTT_HOST      "xxxxxxxx.ala.eu-central-1.emqxsl.com"   // Overview de votre déploiement
#define MQTT_USER      "esp32_irr_b"                            // identifiant propre à l'ESP32
#define MQTT_PASSWORD  "CHANGE_ME"                              // ≠ mot de passe du backend

// ---------- Certificat racine du broker (utilisé si MQTT_VERIFY_CERT = 1) ----------
// Collez ici le contenu du fichier CA téléchargé depuis la console EMQX.
static const char MQTT_ROOT_CA[] = R"EOF(
-----BEGIN CERTIFICATE-----
COLLEZ_ICI_LE_CERTIFICAT_CA
-----END CERTIFICATE-----
)EOF";

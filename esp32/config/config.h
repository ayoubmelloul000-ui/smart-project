#ifndef CONFIG_H
#define CONFIG_H

// identifiants du projet
#define DEVICE_ID "esp32-irr-01"
#define SUJET "01"
#define EQUIPE_TYPE "B"
#define EQUIPE "team01"

// true = valeurs simulees (source = "simulated")
#define SIMULATION_MODE false

// true = coupe la detection de chute de tension (si l'alimentation USB est faible)
#define DESACTIVER_BROWNOUT true

// MQTT
#define MQTT_PORT 8883
#define PUBLISH_MS 2000

// broches
#define DHT_PIN 4
#define DHT_TYPE DHT22
#define SOIL_PIN 34
#define LED_POMPE 18
#define LED_ALERTE 19

// calibration du capteur de sol (valeur brute)
#define SOIL_SEC 4095
#define SOIL_HUMIDE 1300

// seuils par defaut
#define SOL_MIN 35
#define SOL_MAX 60
#define TEMP_MAX 35

// delai entre deux mesures (ms)
#define MESURE_MS 2000

#endif

#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <DHT.h>
#include "soc/soc.h"
#include "soc/rtc_cntl_reg.h"
#include "config.h"
#include "secrets.h"

WiFiClientSecure net;
PubSubClient client(net);
DHT dht(DHT_PIN, DHT_TYPE);

String prefix = String("kit-esp32/") + SUJET + "/" + EQUIPE_TYPE + "/" + EQUIPE;
String topicTelemetry = prefix + "/telemetry";
String topicStatus = prefix + "/status";
String topicCommand = prefix + "/command";
String topicAck = prefix + "/ack";

float temp = 0, hum = 0, sol = 0;
int brut = 0;
bool mesureOk = false;
bool pompe = false;
bool modeAuto = true;
int soilMin = SOL_MIN;
int soilMax = SOL_MAX;

unsigned long tMesure = 0, tPublish = 0, tMqtt = 0, tWifi = 0;
unsigned long attenteMqtt = 5000;

String maintenant() {
  time_t t = time(nullptr);
  if (t < 100000) return "";
  struct tm tm;
  gmtime_r(&t, &tm);
  char buf[25];
  strftime(buf, sizeof(buf), "%Y-%m-%dT%H:%M:%SZ", &tm);
  return String(buf);
}

float lireSol() {
  brut = analogRead(SOIL_PIN);
  float pct = (brut - SOIL_SEC) * 100.0 / (SOIL_HUMIDE - SOIL_SEC);
  if (pct < 0) pct = 0;
  if (pct > 100) pct = 100;
  return pct;
}

#define N_MOY 5
float bufT[N_MOY], bufH[N_MOY], bufS[N_MOY];
int nBuf = 0, iBuf = 0, rejets = 0;
float derniereT = NAN;

float moyenne(float* b, int n) {
  float somme = 0;
  for (int i = 0; i < n; i++) somme += b[i];
  return somme / n;
}

bool valide(float t, float h) {
  if (isnan(t) || isnan(h)) return false;
  if (t < -10 || t > 60) return false;
  if (h < 0 || h > 100) return false;
  if (!isnan(derniereT) && fabs(t - derniereT) > 10 && rejets < 3) return false;
  return true;
}

void mesurer() {
  if (SIMULATION_MODE) {
    temp = random(200, 340) / 10.0;
    hum = random(400, 800) / 10.0;
    sol = random(100, 900) / 10.0;
    mesureOk = true;
  } else {
    float t = dht.readTemperature();
    float h = dht.readHumidity();
    float s = lireSol();
    if (!valide(t, h)) {
      rejets++;
      Serial.println("Mesure rejetee (NaN, bornes ou saut)");
      digitalWrite(LED_ALERTE, HIGH);
      return;
    }
    rejets = 0;
    derniereT = t;
    bufT[iBuf] = t;
    bufH[iBuf] = h;
    bufS[iBuf] = s;
    iBuf = (iBuf + 1) % N_MOY;
    if (nBuf < N_MOY) nBuf++;
    temp = moyenne(bufT, nBuf);
    hum = moyenne(bufH, nBuf);
    sol = moyenne(bufS, nBuf);
    mesureOk = true;
  }

  if (modeAuto) {
    if (sol < soilMin) pompe = true;
    if (sol > soilMax) pompe = false;
    digitalWrite(LED_POMPE, pompe);
  }
  digitalWrite(LED_ALERTE, temp > TEMP_MAX);

  Serial.printf("temp=%.1f airHum=%.1f sol=%.1f%% brut=%d pompe=%s mode=%s\n",
                temp, hum, sol, brut, pompe ? "ON" : "OFF", modeAuto ? "AUTO" : "MANUAL");
}

void publierMesures() {
  String ts = maintenant();
  if (ts == "" || !mesureOk || !client.connected()) return;

  JsonDocument doc;
  doc["deviceId"] = DEVICE_ID;
  doc["timestamp"] = ts;
  doc["source"] = SIMULATION_MODE ? "simulated" : "real";
  JsonObject v = doc["values"].to<JsonObject>();
  v["temperature"] = round(temp * 10) / 10.0;
  v["airHumidity"] = round(hum * 10) / 10.0;
  v["soilMoisture"] = round(sol * 10) / 10.0;
  v["soilRaw"] = brut;
  doc["pump"] = pompe ? "ON" : "OFF";
  doc["mode"] = modeAuto ? "AUTO" : "MANUAL";

  char buf[400];
  serializeJson(doc, buf);
  client.publish(topicTelemetry.c_str(), buf);
  Serial.println("MQTT -> telemetry");
}

void envoyerAck(const char* id, bool ok, const char* raison) {
  JsonDocument doc;
  doc["deviceId"] = DEVICE_ID;
  doc["commandId"] = id;
  doc["status"] = ok ? "OK" : "REJECTED";
  if (!ok) doc["reason"] = raison;
  doc["timestamp"] = maintenant();
  char buf[250];
  serializeJson(doc, buf);
  client.publish(topicAck.c_str(), buf);
  Serial.printf("ACK %s %s\n", id, ok ? "OK" : raison);
}

void onMessage(char* topic, byte* payload, unsigned int len) {
  if (len > 300) {
    envoyerAck("", false, "PAYLOAD_TROP_GRAND");
    return;
  }
  JsonDocument doc;
  if (deserializeJson(doc, (const char*)payload, len)) {
    envoyerAck("", false, "JSON_INVALIDE");
    return;
  }

  const char* id = doc["commandId"] | "";
  const char* dev = doc["deviceId"] | "";
  const char* action = doc["action"] | "";
  const char* valeur = doc["value"] | "";

  if (strlen(id) == 0 || strlen(id) > 40) {
    envoyerAck("", false, "COMMANDID_INVALIDE");
    return;
  }
  if (strcmp(dev, DEVICE_ID) != 0) {
    envoyerAck(id, false, "DEVICE_INCONNU");
    return;
  }

  if (strcmp(action, "PUMP") == 0) {
    if (modeAuto) {
      envoyerAck(id, false, "MODE_AUTO_ACTIF");
      return;
    }
    if (strcmp(valeur, "ON") == 0) pompe = true;
    else if (strcmp(valeur, "OFF") == 0) pompe = false;
    else {
      envoyerAck(id, false, "VALEUR_INVALIDE");
      return;
    }
    digitalWrite(LED_POMPE, pompe);
  } else if (strcmp(action, "MODE") == 0) {
    if (strcmp(valeur, "AUTO") == 0) modeAuto = true;
    else if (strcmp(valeur, "MANUAL") == 0) modeAuto = false;
    else {
      envoyerAck(id, false, "VALEUR_INVALIDE");
      return;
    }
  } else if (strcmp(action, "THRESHOLDS") == 0) {
    if (!doc["soilMin"].is<int>() || !doc["soilMax"].is<int>()) {
      envoyerAck(id, false, "SEUILS_INVALIDES");
      return;
    }
    int mn = doc["soilMin"];
    int mx = doc["soilMax"];
    if (mn < 0 || mx > 100 || mx - mn < 5) {
      envoyerAck(id, false, "SEUILS_INVALIDES");
      return;
    }
    soilMin = mn;
    soilMax = mx;
  } else {
    envoyerAck(id, false, "ACTION_INCONNUE");
    return;
  }

  envoyerAck(id, true, "");
  tPublish = 0;
}

void gererWifi() {
  if (WiFi.status() == WL_CONNECTED) return;
  if (millis() - tWifi < 10000) return;
  tWifi = millis();
  Serial.println("WiFi: reconnexion...");
  WiFi.disconnect();
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
}

void gererMqtt() {
  if (client.connected() || WiFi.status() != WL_CONNECTED) return;
  if (millis() - tMqtt < attenteMqtt) return;
  tMqtt = millis();

  Serial.println("MQTT: connexion...");
  bool ok = client.connect(DEVICE_ID, MQTT_USER, MQTT_PASSWORD,
                           topicStatus.c_str(), 1, true,
                           "{\"deviceId\":\"" DEVICE_ID "\",\"status\":\"offline\"}");
  if (ok) {
    Serial.println("MQTT: connecte");
    client.publish(topicStatus.c_str(), "{\"deviceId\":\"" DEVICE_ID "\",\"status\":\"online\"}", true);
    client.subscribe(topicCommand.c_str(), 1);
    attenteMqtt = 5000;
  } else {
    Serial.printf("MQTT: echec rc=%d\n", client.state());
    attenteMqtt = min(attenteMqtt * 2, 60000UL);
  }
}

void afficherReset() {
  esp_reset_reason_t r = esp_reset_reason();
  Serial.print("Cause du reset: ");
  if (r == ESP_RST_POWERON) Serial.println("mise sous tension");
  else if (r == ESP_RST_BROWNOUT) Serial.println("chute de tension (brownout)");
  else if (r == ESP_RST_PANIC) Serial.println("plantage (panic)");
  else if (r == ESP_RST_SW) Serial.println("reset logiciel");
  else if (r == ESP_RST_WDT || r == ESP_RST_INT_WDT || r == ESP_RST_TASK_WDT) Serial.println("watchdog");
  else Serial.println((int)r);
}

void setup() {
  if (DESACTIVER_BROWNOUT) WRITE_PERI_REG(RTC_CNTL_BROWN_OUT_REG, 0);
  Serial.begin(115200);
  afficherReset();
  pinMode(LED_POMPE, OUTPUT);
  pinMode(LED_ALERTE, OUTPUT);

  digitalWrite(LED_POMPE, HIGH);
  digitalWrite(LED_ALERTE, HIGH);
  delay(1000);
  digitalWrite(LED_POMPE, LOW);
  digitalWrite(LED_ALERTE, LOW);

  dht.begin();

  delay(500);
  WiFi.mode(WIFI_STA);
  WiFi.setTxPower(WIFI_POWER_8_5dBm);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  configTime(0, 0, "pool.ntp.org");

  net.setInsecure();
  client.setServer(MQTT_HOST, MQTT_PORT);
  client.setCallback(onMessage);
  client.setKeepAlive(30);
  client.setBufferSize(512);

  Serial.println("Demarrage OK");
}

void loop() {
  gererWifi();
  gererMqtt();
  client.loop();

  if (millis() - tMesure >= MESURE_MS) {
    tMesure = millis();
    mesurer();
  }

  if (millis() - tPublish >= PUBLISH_MS) {
    tPublish = millis();
    publierMesures();
  }
}

#include <DemoProject.h>
#include <ESP8266React.h>
#include <LittleFS.h>
#include <WiFi.h>

#define SERIAL_BAUD_RATE 115200

AsyncWebServer* server;
ESP8266React* esp8266React;
DemoProject* demoProject;

void setup() {
  // start serial and filesystem
  Serial.begin(SERIAL_BAUD_RATE);

  // start the file system (must be done before starting the framework)
#ifdef ESP32
  LittleFS.begin(true);
#elif defined(ESP8266)
  LittleFS.begin();
#endif

  // FORCE TCP/IP STACK INITIALIZATION
  // On modern ESP32 cores, LwIP is lazily initialized. If we do not force it,
  // AsyncWebServer will crash with "Invalid mbox" when binding the TCP socket.
  WiFi.mode(WIFI_STA);
  WiFi.begin("dummy_ssid", "dummy_password");
  delay(100);

  // Instantiate objects AFTER system is initialized
  server = new AsyncWebServer(80);
  esp8266React = new ESP8266React(server, &LittleFS);
  demoProject = new DemoProject(server, &LittleFS, esp8266React->getSecurityManager());

  // start the framework and demo project
  esp8266React->begin();

  // start the demo project
  demoProject->begin();

  // start the server
  server->begin();
}

void loop() {
  // run the framework's loop function
  esp8266React->loop();

  // run the demo project's loop function
  demoProject->loop();
}

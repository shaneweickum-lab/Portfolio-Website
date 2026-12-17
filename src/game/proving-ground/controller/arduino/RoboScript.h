// Host-side declaration of the RoboScript component API, used to check that controller source is valid C++.
// A real hardware backend would implement these; none exists yet. Units: speed -1..1, distance in centimetres.
#pragma once
#include <math.h>
#define constrain(x, lo, hi) ((x) < (lo) ? (lo) : ((x) > (hi) ? (hi) : (x)))
unsigned long millis();
unsigned long micros();
class Motor { public: explicit Motor(const char* id); void setSpeed(float s); void stop(); };
class DistanceSensor { public: explicit DistanceSensor(const char* id); float readCM(); float readMeters(); float readLeftCM(); float readRightCM(); };
class GoalSensor { public: explicit GoalSensor(const char* id); float bearing(); float distance(); float stage(); };
class Gripper { public: explicit Gripper(const char* id); void close(); void open(); };
class Gyro { public: explicit Gyro(const char* id); float heading(); };
void setup();
void loop();

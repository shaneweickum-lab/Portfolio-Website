/**
 * The real-hardware 3D models for the Proving Ground, modelled from the parts in an Arduino Uno R3 robot kit.
 * Files live in public/models/proving-ground/. All are in metres. Each file keeps its own export convention, so the
 * orientation of every model is recorded here, not guessed at load time.
 *
 * Specs marked "datasheet" are typical published values for the part family, not measurements of one unit:
 * check them against the data sheet that came with your own kit. Dimensions marked "model" are measured from the
 * 3D file itself.
 */
export type ModelId = "chassis" | "wheel" | "motor" | "ultrasonic" | "uno" | "battery" | "imu" | "servo" | "camera" | "lidar" | "encoder" | "pantilt" | "workshop";

export interface ModelInfo {
  id: ModelId;
  file: string;
  label: string;
  /** What it is, in a sentence. */
  blurb: string;
  /** Up axis of the file as exported. Blender glTF exports are Y-up; the chassis came from a CAD export and is Z-up. */
  up: "y" | "z";
  /** Heavy files are loaded only at high render quality, and always in the parts viewer. */
  heavy: boolean;
  /** Typical published specifications (datasheet, not measured). */
  specs: [string, string][];
  /** What the simulator models for this part, and what it does not. */
  sim: string;
}

export const MODEL_BASE = "/models/proving-ground/";

export const MODELS: Record<ModelId, ModelInfo> = {
  chassis: {
    id: "chassis", file: "TPG_Light_Chassis.glb", label: "Light chassis plate set", up: "z", heavy: false,
    blurb: "Base plate, electronics deck on four standoffs, side rails and front and rear sensor bulkheads.",
    specs: [["Footprint", "about 260 × 180 mm (model)"], ["Layers", "base plate, 22 mm gap for the battery holder, electronics deck"]],
    sim: "Sets the Light hull's mass and hit points in the parts catalogue. Its shape does not change collisions: the simulator uses a circle.",
  },
  wheel: {
    id: "wheel", file: "TPG_Traction_Wheel_65mm_LOD.glb", label: "Traction wheel, 65 mm", up: "z", heavy: false,
    blurb: "Hub and tread tyre for a TT gear motor's shaft. Four fit the kit.",
    specs: [["Diameter", "65 mm (model)"], ["Width", "about 26 mm (model)"]],
    sim: "Wheel spin in the replay follows the drive output. Slip on belts and floor grip come from the drive type, not from tread geometry.",
  },
  motor: {
    id: "motor", file: "TPG_TT_Motor_Assembly_LOD.glb", label: "TT gear motor", up: "y", heavy: false,
    blurb: "A brushed DC motor with a plastic gearbox and a double-ended output shaft.",
    specs: [["Supply", "about 3 to 6 V (datasheet, typical)"], ["Gear ratio", "commonly 1:48 (datasheet, typical; check your kit)"], ["Body", "about 105 × 36 × 53 mm with leads (model)"]],
    sim: "The motor size you choose sets thrust and power draw. The model is the same for all three sizes.",
  },
  ultrasonic: {
    id: "ultrasonic", file: "TPG_Ultrasonic_Assembly_LOD.glb", label: "HC-SR04 ultrasonic sensor", up: "y", heavy: false,
    blurb: "The two-transducer distance sensor on its mounting bracket. Trigger on one pin, echo on another.",
    specs: [["Supply", "5 V, about 15 mA (datasheet)"], ["Range", "2 to 400 cm (datasheet)"], ["Trigger", "10 µs pulse (datasheet)"]],
    sim: "Modelled as a 30° beam, 40 units (4 m) long, with a real echo-pulse width. Soft surfaces, angled walls and crosstalk are not modelled.",
  },
  uno: {
    id: "uno", file: "TPG_Uno_R3.glb", label: "Arduino Uno R3", up: "y", heavy: true,
    blurb: "The microcontroller board that runs your sketch.",
    specs: [["Chip", "ATmega328P at 16 MHz (datasheet)"], ["Memory", "32 KB flash, 2 KB SRAM, 1 KB EEPROM (datasheet)"], ["Logic", "5 V, 14 digital pins, 6 PWM, 6 analog in (datasheet)"], ["Board", "about 73 × 53 mm (model)"]],
    sim: "Your sketch really runs on a simulated Uno: int is 16 bit, memory is limited, delay() takes real time. Interrupts and EEPROM are not modelled.",
  },
  battery: {
    id: "battery", file: "TPG_AA_Battery_Optimized.glb", label: "4 × AA battery holder", up: "y", heavy: true,
    blurb: "Four AA cells in a holder, sitting between the base plate and the deck (hidden under the deck in the arena; visible in the exploded view).",
    specs: [["Cells", "4 × AA, about 6 V nominal with alkaline (datasheet, typical)"], ["Holder", "about 90 × 77 mm footprint (model)"]],
    sim: "Battery size sets capacity, with a disclosed scale factor so a level fits in minutes. Voltage sag and cell chemistry are not modelled.",
  },
  imu: {
    id: "imu", file: "TPG_MPU6050_Optimized.glb", label: "MPU-6050 IMU", up: "y", heavy: false,
    blurb: "A 3-axis gyroscope and 3-axis accelerometer on a small breakout board, read over I²C.",
    specs: [["Gyro range", "±250, 500, 1000 or 2000 °/s (datasheet)"], ["Accelerometer range", "±2, 4, 8 or 16 g (datasheet)"], ["Bus", "I²C, address 0x68 (0x69 with AD0 high) (datasheet)"], ["Chip supply", "2.375 to 3.46 V; many breakouts add a regulator (datasheet)"]],
    sim: "The Gyroscope slot gives your heading. Reading the chip's registers through Wire, drift and noise are not modelled yet.",
  },
  servo: {
    id: "servo", file: "TPG_SG90_Servo_Optimized.glb", label: "SG90 micro servo", up: "y", heavy: false,
    blurb: "A hobby servo with a three-wire lead. The walker uses eight of them.",
    specs: [["Supply", "about 4.8 to 6 V (datasheet, typical)"], ["Speed", "about 0.1 s per 60° (datasheet, typical)"], ["Torque", "about 1.8 kg·cm at 4.8 V (datasheet, typical)"], ["Travel", "about 180°, 1 ms pulse to 2 ms pulse, 50 Hz (datasheet, typical)"]],
    sim: "Servo.h pulses of 544 to 2400 µs map to 0 to 180° and the servo slews at 600 °/s, matching the typical speed. Torque limits, stalling and current draw are not modelled.",
  },
  camera: {
    id: "camera", file: "TPG_FPV_Camera_Optimized.glb", label: "FPV camera module", up: "y", heavy: false,
    blurb: "A small board camera with a four-pin lead.",
    specs: [["Ports", "four pins (A to D) on the model"]],
    sim: "Not modelled: the simulator has no camera sensor.",
  },
  lidar: {
    id: "lidar", file: "TPG_LR360_Optimized.glb", label: "LR360 spinning lidar", up: "y", heavy: false,
    blurb: "A 360° ranging module with a rotating head and a four-pin serial port (VCC, GND, TX, RX).",
    specs: [["Port", "VCC, GND, TX, RX on the model"], ["Mounting", "four holes, 82 × 48 mm on the model"]],
    sim: "Not modelled: the simulator has ultrasonic rangers, not a scanning lidar.",
  },
  encoder: {
    id: "encoder", file: "TPG_QE20_Optimized.glb", label: "QE20 optical encoder", up: "y", heavy: false,
    blurb: "A slotted disc on a brass hub with a photo interrupter, giving two offset signals (A and B) to count turns and direction.",
    specs: [["Pins", "A, B, GND, VCC on the model"], ["Channels", "two optical channels, offset (quadrature) on the model"]],
    sim: "Not modelled yet: the simulator has no wheel encoders, so odometry is not available to your code.",
  },
  pantilt: {
    id: "pantilt", file: "TPG_Pan_Tilt_Assembly.glb", label: "Pan-tilt camera mount", up: "y", heavy: true,
    blurb: "Two servos stacked as a yaw (pan) and pitch (tilt) mount carrying the camera.",
    specs: [["Axes", "pan and tilt, one servo each (on the model)"]],
    sim: "Not modelled: no pan-tilt head or camera in the simulator.",
  },
  workshop: {
    id: "workshop", file: "TPG_Robotics_Workshop_Optimized.glb", label: "Robotics workshop", up: "y", heavy: false,
    blurb: "The workshop room and assembly platform behind the Workshop's workbench.",
    specs: [["Room", "about 5.4 × 5.7 m on the model"]],
    sim: "Scenery only.",
  },
};

export const MODEL_ORDER: ModelId[] = ["uno", "chassis", "motor", "wheel", "ultrasonic", "imu", "servo", "battery", "encoder", "lidar", "camera", "pantilt"];
/** The parts shown in the viewer: every model except the room. */

/**
 * The kit is drawn at this fraction of true size so the whole robot fits the simulator's collision circle
 * (ROBOT_R = 0.8 units, 1 unit = 0.1 m). Proportions are exact; only the overall scale is reduced. The parts viewer
 * shows everything at true size.
 */
export const KIT_SCALE = 0.55;
/** Metres to world units (1 unit = 0.1 m, decision D3). */
export const UNITS_PER_METRE = 10;

/**
 * Course 9 of the Proving Ground curriculum: From Code to Hardware. DRAFT for the author to edit. Lesson N pairs with guided
 * challenge N. The challenges are simulator challenges; nothing in this course has been built, wired or run on a real board,
 * and the lessons say so. Seeded unpublished by scripts/seed-hardware.mjs.
 */
import type { CourseSeed, LessonSeed } from "./course-seeds";

export const HARDWARE_COURSE: CourseSeed & { wing: "tech" } = {
  title: "From Code to Hardware: What a Simulator Cannot Prove",
  slug: "from-code-to-hardware",
  description:
    "Ten lessons on taking a simulated robot design towards a real microcontroller project: reading Arduino-style code, naming parts and pins, scale, safety, readiness, a parts list, reviewing code you did not write, bench testing and reporting honestly. The simulator tests designs; it cannot test wiring, power or safety, and this course never pretends otherwise.",
  level: "advanced",
  duration_weeks: 3,
  price_usd: 0,
  featured: false,
  wing: "tech",
};

const TRY = (name: string, extra = "") =>
  `\n\n## Try it in the Proving Ground\n\nOpen the challenge **${name}** from the card below. ${extra}This is a simulator challenge. It practises the habit; it does not test any real hardware. Your target is to clear at least 8 of 10 maps with **Stress ×10**.`;

export const HARDWARE_LESSONS: LessonSeed[] = [
  {
    title: "Simulation is not reality", slug: "simulation-is-not-reality", duration_minutes: 14,
    description: "What a simulator leaves out.",
    content: `## What a simulator gives you

A simulator is fast, safe and repeatable. You can run a hundred maps in a minute and break nothing.

## What it leaves out

Real motors are not identical and do not start at the same speed. Real sensors are noisy and have blind spots. Batteries sag under load. Wheels slip. Wires come loose. A simulator models some of this and ignores the rest, and you cannot tell which from the outside.

## "Works in simulation" is a claim with limits

It means the design works on the simulator's rules. It does not mean the robot will work, or that it is safe. Say what you tested and where.

## Ask the LLM the right question

Not "will this work on a real robot?" but "what does this simulation not model that a real robot would face?" Treat the answer as a list of questions to check, not a verdict.${TRY("Reality Gap", "Version 1 wins now and then. Test it across maps before you trust it. ")}`,
  },
  {
    title: "Arduino-style code", slug: "arduino-style-code", duration_minutes: 14,
    description: "Reading setup and loop.",
    content: `## Two functions

An Arduino-style program has \`setup()\`, which runs once at power-up, and \`loop()\`, which repeats forever. Everything the robot does is inside \`loop()\`, one pass at a time.

## The Laboratory's C++ option

The Laboratory can take a controller written in a documented subset of Arduino C++. It is translated and run by the simulator. It is not a full C++ compiler: things outside the subset, such as \`while\`, \`delay()\` and \`Serial\`, are refused with a line-specific message.

## Differences to know about

In the subset every number is a floating-point number, so integer division does not truncate. \`millis()\` is simulated time, not wall-clock time. The simulator runs 20 loops per second.

## Read before you run

Ask the LLM to explain a sketch line by line, then check it against the code yourself. What does it do at power-up? What does it repeat? What happens if a sensor reads nothing?${TRY("Setup and Loop", "Read how Version 1 starts and what it repeats. ")}`,
  },
  {
    title: "Components and pins", slug: "components-and-pins", duration_minutes: 14,
    description: "Naming motors and sensors.",
    content: `## Every part has a name and a place

In a controller, each part is a named object: a left motor, a right motor, a front distance sensor. On a real board each one also needs pins. A motor driver needs a speed pin and direction pins. An ultrasonic sensor needs a trigger pin and an echo pin.

## Only some parts have a hardware profile

The export in this project describes a small, deliberately limited set: two geared DC motors on a motor driver, one HC-SR04-style distance sensor and an emergency-stop input. Parts without a profile, such as a goal beacon, are refused rather than faked. A real robot has no goal beacon unless you build one.

## Make a table

Write every part, its pins and its purpose. Paste the table into every request to the LLM. A program that uses a part you have not listed will not work.${TRY("Pin It Down", "List every part Version 1 has and what each is for. ")}`,
  },
  {
    title: "Units and scale", slug: "units-and-scale", duration_minutes: 14,
    description: "Sim units versus real units.",
    content: `## A number means nothing without a unit

In the simulator a distance is in simulated units. A real distance sensor reports centimetres. If the controller says "turn when something is closer than 4", you must know whether 4 is simulated metres or real centimetres.

## The scale factor

The exported project defines a scale factor, because the simulated robot is about five times the size of a hobby robot. Thresholds written for the simulator have to be converted and then checked.

## Speed, too

Real motors are slower to start and have a minimum power below which the wheels do not turn. The export caps motor power so a first test is slow.

## Ask for conversions, then check them

Have the LLM list every number in the controller and say what unit it is in. Check each by hand.${TRY("Scale It", "Think about which numbers would change. ")}`,
  },
  {
    title: "Safety first", slug: "safety-first", duration_minutes: 14,
    description: "E-stop, watchdog, limits.",
    content: `## A robot can hurt someone

A small robot can pinch fingers, run off a table or overheat a battery. Safety is not an extra feature. It comes first.

## Three protections the export includes

- **Emergency stop.** An input wired to a button that stops the motors.
- **Arming delay.** The motors stay off for a few seconds after power-up.
- **Watchdog.** If a loop takes too long, the motors stop.

The export also caps motor power. These are defaults to review, not proof that your robot is safe.

## Bench rules

Wheels off the ground for the first test. A physical power switch within reach. An adult supervising. Never run the first test on the floor.

## Ask the LLM to find what is missing, not to approve

"What could go wrong with this design that the safety list does not cover?"${TRY("Fail Safe", "Choose what protects the design and say what you give up. ")}`,
  },
  {
    title: "Readiness", slug: "readiness", duration_minutes: 14,
    description: "What must be true before building.",
    content: `## Not ready until it is ready

The project's readiness report is deliberately conservative. A design is "simulation only" until it is an Arduino C++ controller. It becomes "physical hardware configuration incomplete" if it uses parts with no profile. At best it reaches "physically compatible design (not yet compiled or tested on hardware)".

## What it cannot say

It never says the sketch has compiled with the Arduino tools, and it never says a robot has been built or run. It has no way to know.

## Your own checklist

Write down what must be true before you build: every part has a profile, every number has a unit, safety is wired, power is sized, and you know how you will test.

## Use the LLM as a second reader

Paste the readiness report and your checklist and ask which items are missing.${TRY("Readiness Check", "Write the list of what must be true, and see which items Version 1 misses. ")}`,
  },
  {
    title: "Bill of materials", slug: "bill-of-materials", duration_minutes: 14,
    description: "Parts, costs, substitutes.",
    content: `## A list of what to buy

A bill of materials names each part, how many, roughly what it costs and a possible substitute. The exported project includes one for the profiled parts.

## Substitutes are risks

A "similar" motor driver may use different pins, a different voltage or a different current limit. Check the data sheet, not the product title.

## Check it against the design

Cost and mass limit the simulated design, and the same trade-off applies in real life. A heavier robot needs bigger motors and a bigger battery.

## Ask the LLM, and verify the answers

Ask for substitutes, and then look up each one's data sheet yourself. Do not accept a part number, a price or a rating you have not checked.${TRY("Shopping List", "Find a design that fits the cost and mass limits and still wins. ")}`,
  },
  {
    title: "Review LLM-written C++", slug: "review-llm-written-c-plus-plus", duration_minutes: 14,
    description: "Reading code you did not write.",
    content: `## Code from an assistant is code from a stranger

It may look confident and be wrong. It may use a function that does not exist on your board, or skip a safety check.

## Review checklist

1. Does it do what you asked, and nothing extra?
2. Does it use only parts you have named?
3. Does it handle a sensor that reads nothing, or reads nonsense?
4. Does it have a way to stop?
5. Are all numbers in the right units?
6. Is there anything that blocks, such as a long wait inside the loop?

## Fix only what is wrong

Change one thing, run it, and see. If you rewrite everything you no longer know what fixed it.${TRY("Code Review", "Version 1 was written by someone else. Find what it cannot handle and fix only that. ")}`,
  },
  {
    title: "Bring up a real robot", slug: "bring-up-a-real-robot", duration_minutes: 14,
    description: "Bench tests before floor tests.",
    content: `## One thing at a time

If you power up everything at once and it does not work, you will not know why. Bring a machine up in order.

## A sensible order

1. Check the wiring against the pin table with the power off.
2. Power the board alone. Does it start?
3. Test the emergency stop first.
4. Test one motor, wheels off the ground, at low power.
5. Test the second motor.
6. Test the sensor by itself, looking at its readings.
7. Only then run the full program, still with the wheels off the ground.
8. Only then, a first slow test on the floor, with a person watching.

## Write down what each test shows

A test that you did not write down did not happen.

This project has not been used to build or test a physical robot. These steps are general practice; follow a trusted guide for your parts.${TRY("Bench Test", "Test one thing at a time, in order, and note what each result proves. ")}`,
  },
  {
    title: "Report honestly", slug: "report-honestly", duration_minutes: 14,
    description: "What was and was not verified.",
    content: `## A report is a claim

Someone will read your report and decide what to do. If you say "tested", they will believe it was.

## Three columns

- **Verified here:** what you ran, how many times, under what rules.
- **Not verified:** what you did not test.
- **Assumed:** what you are relying on without checking.

## Say it in plain words

"It cleared 9 of 10 simulated maps. It has not been compiled with Arduino tools. It has not been run on a robot."

## Never let the LLM overstate

Ask it to write the report, then strike every claim you cannot back up.${TRY("Honest Report", "When you finish, write the three columns for your design. ")}`,
  },
];

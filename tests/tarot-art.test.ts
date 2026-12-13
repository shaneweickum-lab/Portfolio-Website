import { test } from "node:test";
import assert from "node:assert/strict";
import { classify } from "../src/lib/tarot-art";

const key = (f: string) => { const c = classify(f); return c.kind === "card" ? c.key : c.kind; };

test("major arcana by name, with or without numbers and 'the'", () => {
  assert.equal(key("00-the-fool.png"), "major-0");
  assert.equal(key("The_Fool.webp"), "major-0");
  assert.equal(key("major_01_magician.jpg"), "major-1");
  assert.equal(key("High Priestess.png"), "major-2");
  assert.equal(key("10 wheel of fortune.png"), "major-10");
  assert.equal(key("12_the_hanged_man.png"), "major-12");
  assert.equal(key("20-judgment.png"), "major-20");
  assert.equal(key("21.png"), "major-21");
  assert.equal(key("The World.png"), "major-21");
});

test("wands by rank word or number, either order", () => {
  assert.equal(key("ace of wands.png"), "wands-1");
  assert.equal(key("Ace_of_Wands.webp"), "wands-1");
  assert.equal(key("wands_02.png"), "wands-2");
  assert.equal(key("10-of-wands.jpg"), "wands-10");
  assert.equal(key("Page-of-Wands.jpg"), "wands-11");
  assert.equal(key("knight_of_wands.png"), "wands-12");
  assert.equal(key("queen wands.png"), "wands-13");
  assert.equal(key("wands-king.png"), "wands-14");
});

test("the card back, and files that cannot be matched", () => {
  assert.equal(key("card-back.png"), "back");
  assert.equal(key("back.webp"), "back");
  assert.equal(key("tarot_cardback_final.png"), "back");
  assert.equal(key("ace of cups.png"), "cups-1");
  assert.equal(key("random-image.png"), "unknown");
  assert.equal(key("wands.png"), "unknown");
});

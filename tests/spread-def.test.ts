import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { cleanSpreadDef, layout, spreadOf } from "../src/lib/spread-def";
import { SPREADS } from "../src/data/spreads";

const card = (x: number, y: number, label = "L", extra: object = {}) => ({ label, hint: "", x, y, ...extra });

describe("custom spread validation", () => {
  it("accepts a simple spread, snaps to quarter steps and moves it to the origin", () => {
    const r = cleanSpreadDef({ name: " Fork ", blurb: "", positions: [card(2.1, 1.1), card(4.4, 1.1)] });
    assert.ok(r.ok);
    if (r.ok) {
      assert.equal(r.value.name, "Fork");
      assert.deepEqual(r.value.positions.map((p) => [p.x, p.y]), [[0, 0], [2.5, 0]]);
    }
  });
  it("rejects bad input", () => {
    assert.equal(cleanSpreadDef({ name: "", positions: [card(0, 0)] }).ok, false);
    assert.equal(cleanSpreadDef({ name: "A", positions: [] }).ok, false);
    assert.equal(cleanSpreadDef({ name: "A", positions: Array.from({ length: 13 }, (_, i) => card(i % 7, 0, "x" + i)) }).ok, false);
    assert.equal(cleanSpreadDef({ name: "A", positions: [card(0, 0, "")] }).ok, false);
    assert.equal(cleanSpreadDef({ name: "A", positions: [card(NaN, 0)] }).ok, false);
    assert.equal(cleanSpreadDef({ name: "A", positions: [card(0, 0, "x".repeat(41))] }).ok, false);
    assert.equal(cleanSpreadDef({ name: "A", positions: [card(0, 0), card(20, 0)] }).ok, false); // too far apart
  });
  it("refuses overlapping cards, but allows a crossing card on top of one", () => {
    assert.equal(cleanSpreadDef({ name: "A", positions: [card(0, 0), card(0.5, 0.5)] }).ok, false);
    assert.equal(cleanSpreadDef({ name: "A", positions: [card(0, 0), card(0, 0, "X", { crossed: true })] }).ok, true);
    assert.equal(cleanSpreadDef({ name: "A", positions: [card(0, 0), card(3, 0, "X", { crossed: true })] }).ok, false); // crosses nothing
  });
  it("every built-in spread passes the same rules, so classics can be copied", () => {
    for (const s of SPREADS) {
      const r = cleanSpreadDef({ name: s.name, positions: s.positions.map((p) => ({ ...p, x: Math.round(p.x * 4) / 4, y: Math.round(p.y * 4) / 4 })) });
      assert.ok(r.ok, `${s.id}: ${r.ok ? "" : r.error}`);
    }
  });
  it("lays out a board and prefers a row's own copy over the built-in one", () => {
    const l = layout("custom:x", "N", "", [card(0, 0), card(2, 0)]);
    assert.equal(l.width, 3); assert.equal(l.height, 1.5);
    assert.equal(spreadOf({ spread: "custom:x", spread_def: l })?.name, "N");
    assert.equal(spreadOf({ spread: "single" })?.name, "Single card");
    assert.equal(spreadOf({ spread: "custom:gone" }), undefined);
  });
});

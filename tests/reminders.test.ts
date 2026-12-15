import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { reminderWhen } from "../src/lib/reminders";
import { clientWhen } from "../src/lib/push";

describe("reminder wording", () => {
  const now = Date.parse("2026-12-15T14:00:00Z"); // 8:00 AM in Chicago
  it("says today / tomorrow in the client's own zone", () => {
    assert.equal(reminderWhen("2026-12-15T21:00:00Z", "America/Chicago", now), "today at 3:00 PM");
    assert.equal(reminderWhen("2026-12-16T15:30:00Z", "America/Chicago", now), "tomorrow at 9:30 AM");
  });
  it("uses the zone's calendar, not UTC's", () => {
    // 03:00 UTC on the 16th is still the evening of the 15th in Chicago.
    assert.equal(reminderWhen("2026-12-16T03:00:00Z", "America/Chicago", now), "today at 9:00 PM");
  });
  it("falls back to UTC for a bad zone", () => {
    assert.match(reminderWhen("2026-12-15T21:00:00Z", "Not/AZone", now), /9:00 PM$/);
  });
  it("formats a full date for confirmations", () => {
    assert.equal(clientWhen("2026-12-16T21:00:00Z", "America/Chicago"), "Wed, Dec 16 at 3:00 PM");
    assert.match(clientWhen("2026-12-16T21:00:00Z", "bogus"), /Dec 16/);
  });
});

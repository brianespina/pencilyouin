import { describe, expect, test } from "vitest";
import { dayOfWeek, toInstant, toMinutes } from "./time";

describe("dayOfWeek", () => {
  test("Monday is 1", () => {
    expect(dayOfWeek("2026-12-21")).toBe(1);
  });

  test("Saturday is 6", () => {
    expect(dayOfWeek("2026-12-26")).toBe(6);
  });

  test("Sunday is 7, not 0", () => {
    expect(dayOfWeek("2026-12-20")).toBe(7);
  });

  test("handles a leap day", () => {
    expect(dayOfWeek("2028-02-29")).toBe(2); // Tuesday
  });
});

describe("toMinutes", () => {
  test("converts a morning time", () => {
    expect(toMinutes("09:30")).toBe(570);
  });

  test("midnight is 0", () => {
    expect(toMinutes("00:00")).toBe(0);
  });

  test("the last minute of the day is 1439", () => {
    expect(toMinutes("23:59")).toBe(1439);
  });

  test("ignores seconds, the format Postgres returns", () => {
    expect(toMinutes("17:00:00")).toBe(1020);
  });
});

describe("toInstant", () => {
  const NY = "America/New_York";

  test("9:00 in New York is 14:00 UTC in winter (EST, UTC-5)", () => {
    expect(toInstant("2026-12-14", 540, NY).toISOString()).toBe(
      "2026-12-14T14:00:00.000Z",
    );
  });

  test("9:00 in New York is 13:00 UTC in summer (EDT, UTC-4)", () => {
    expect(toInstant("2026-07-13", 540, NY).toISOString()).toBe(
      "2026-07-13T13:00:00.000Z",
    );
  });

  test("keeps the minutes, not just the hour", () => {
    expect(toInstant("2026-12-14", 570, NY).toISOString()).toBe(
      "2026-12-14T14:30:00.000Z",
    );
  });

  test("midnight in New York is still the same date in UTC", () => {
    expect(toInstant("2026-12-14", 0, NY).toISOString()).toBe(
      "2026-12-14T05:00:00.000Z",
    );
  });

  test("late evening in New York is the next day in UTC", () => {
    expect(toInstant("2026-12-14", 1439, NY).toISOString()).toBe(
      "2026-12-15T04:59:00.000Z",
    );
  });

  test("uses the zone it is given (Manila, UTC+8, no DST)", () => {
    expect(toInstant("2026-12-14", 540, "Asia/Manila").toISOString()).toBe(
      "2026-12-14T01:00:00.000Z",
    );
  });

  test("on the spring-forward day, 9:00 is already daylight time", () => {
    expect(toInstant("2027-03-14", 540, NY).toISOString()).toBe(
      "2027-03-14T13:00:00.000Z",
    );
  });

  test("on the fall-back day, 9:00 is already standard time", () => {
    expect(toInstant("2027-11-07", 540, NY).toISOString()).toBe(
      "2027-11-07T14:00:00.000Z",
    );
  });

  // Documents current behaviour, not necessarily the behaviour we want.
  // 2:30 AM does not exist on the spring-forward day (clocks jump 2:00 -> 3:00).
  // Luxon moves it forward an hour, to 3:30 AM daylight time.
  test("a time inside the spring-forward gap is pushed forward an hour", () => {
    expect(toInstant("2027-03-14", 150, NY).toISOString()).toBe(
      "2027-03-14T07:30:00.000Z",
    );
  });
});

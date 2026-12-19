import { expect, describe, it } from "vitest";
import { slotsInAvailRange, removeBookedSlots, generateSlots } from "./slots";
import { toInstant } from "./time";

describe("slotsInAvailRange", () => {
  it("fills a range with 30-minute service slots with a 30-minute step", () => {
    expect(slotsInAvailRange("09:00", "12:00", 30, 30)).toEqual([
      540, 570, 600, 630, 660, 690,
    ]);
  });

  it("fills a range with 60-minute service slots with a 30-minute step", () => {
    expect(slotsInAvailRange("09:00", "12:00", 30, 60)).toEqual([
      540, 570, 600, 630, 660,
    ]);
  });

  it("fills a range with 45-minute service slots with a 15-minute step", () => {
    expect(slotsInAvailRange("09:00", "12:00", 15, 45)).toEqual([
      540, 555, 570, 585, 600, 615, 630, 645, 660, 675,
    ]);
  });

  it("not enough time for slots", () => {
    expect(slotsInAvailRange("09:00", "09:20", 30, 30)).toEqual([]);
  });
});

describe("removeBookedSlots", () => {
  // 9:00–12:00 in 30-minute steps
  const morning30 = [540, 570, 600, 630, 660, 690];

  it("keeps every slot when there are no bookings", () => {
    expect(removeBookedSlots(morning30, [], 30)).toEqual(morning30);
  });

  it("removes slots covered by a booking, keeps back-to-back neighbors", () => {
    // booking 10:00–11:00
    expect(
      removeBookedSlots(morning30, [{ start: 600, end: 660 }], 30),
    ).toEqual([540, 570, 660, 690]);
  });

  it("removes a slot whose duration runs into a booking", () => {
    // 60-minute service; booking 10:00–10:30
    const morning60 = [540, 570, 600, 630, 660];
    expect(
      removeBookedSlots(morning60, [{ start: 600, end: 630 }], 60),
    ).toEqual([540, 630, 660]);
  });

  it("removes slots partially overlapping an off-grid booking", () => {
    // booking 10:15–10:45 overlaps both the 10:00 and 10:30 slots
    expect(
      removeBookedSlots(morning30, [{ start: 615, end: 645 }], 30),
    ).toEqual([540, 570, 660, 690]);
  });

  it("handles several back-to-back bookings", () => {
    // 9:00–9:30, 9:30–10:00, 10:00–11:00 (the seeded Monday)
    const bookings = [
      { start: 540, end: 570 },
      { start: 570, end: 600 },
      { start: 600, end: 660 },
    ];
    expect(removeBookedSlots(morning30, bookings, 30)).toEqual([660, 690]);
  });
});

expect(toInstant("2026-12-14", 540, "America/New_York").toISOString()).toBe(
  "2026-12-14T14:00:00.000Z",
); // 9:00 New York = 14:00 UTC in December

// The seeded Monday for Dr. Santos, December 14, 2026.
// New York is UTC-5 in December, so 9:00 New York = 14:00Z.
const seededMonday = {
  date: "2026-12-14",
  timezone: "America/New_York",
  availability: [
    { startTime: "09:00:00", endTime: "12:00:00" },
    { startTime: "13:00:00", endTime: "17:00:00" },
  ],
  blackouts: [] as { startDate: string; endDate: string }[],
  bookings: [
    // 9:00-9:30, 9:30-10:00, 10:00-11:00 New York
    {
      startsAt: new Date("2026-12-14T14:00:00Z"),
      endsAt: new Date("2026-12-14T14:30:00Z"),
    },
    {
      startsAt: new Date("2026-12-14T14:30:00Z"),
      endsAt: new Date("2026-12-14T15:00:00Z"),
    },
    {
      startsAt: new Date("2026-12-14T15:00:00Z"),
      endsAt: new Date("2026-12-14T16:00:00Z"),
    },
  ],
  duration: 30,
  stepMinutes: 30,
  // Well before the date, so no slot counts as "in the past".
  now: new Date("2026-12-01T00:00:00Z"),
};

// Compare as ISO strings so a failure shows the exact instant that differs.
const iso = (slots: Date[]) => slots.map((d) => d.toISOString());

// 11:00, 11:30, then 13:00 to 16:30 New York
const seededMondayExpected = [
  "2026-12-14T16:00:00.000Z",
  "2026-12-14T16:30:00.000Z",
  "2026-12-14T18:00:00.000Z",
  "2026-12-14T18:30:00.000Z",
  "2026-12-14T19:00:00.000Z",
  "2026-12-14T19:30:00.000Z",
  "2026-12-14T20:00:00.000Z",
  "2026-12-14T20:30:00.000Z",
  "2026-12-14T21:00:00.000Z",
  "2026-12-14T21:30:00.000Z",
];

describe("generateSlots", () => {
  describe("availability", () => {
    it("returns the open slots for the seeded Monday", () => {
      expect(iso(generateSlots(seededMonday))).toEqual(seededMondayExpected);
    });

    it("returns slots in order even when availability rows arrive out of order", () => {
      const slots = generateSlots({
        ...seededMonday,
        availability: [
          { startTime: "13:00:00", endTime: "17:00:00" },
          { startTime: "09:00:00", endTime: "12:00:00" },
        ],
      });
      expect(iso(slots)).toEqual(seededMondayExpected);
    });

    it("returns no slots on a day off", () => {
      expect(generateSlots({ ...seededMonday, availability: [] })).toEqual([]);
    });

    it("never offers a slot that runs into the lunch gap", () => {
      // 60-minute service: 11:00 fits (ends 12:00), 11:30 would not.
      // Afternoon runs 13:00 to 16:00 (last one ends at 17:00).
      const slots = generateSlots({ ...seededMonday, duration: 60 });
      expect(iso(slots)).toEqual([
        "2026-12-14T16:00:00.000Z",
        "2026-12-14T18:00:00.000Z",
        "2026-12-14T18:30:00.000Z",
        "2026-12-14T19:00:00.000Z",
        "2026-12-14T19:30:00.000Z",
        "2026-12-14T20:00:00.000Z",
        "2026-12-14T20:30:00.000Z",
        "2026-12-14T21:00:00.000Z",
      ]);
    });
  });

  describe("bookings", () => {
    it("offers every slot when nothing is booked", () => {
      const slots = generateSlots({ ...seededMonday, bookings: [] });
      // 9:00 to 11:30 (6) and 13:00 to 16:30 (8)
      expect(slots).toHaveLength(14);
      expect(slots[0].toISOString()).toBe("2026-12-14T14:00:00.000Z");
    });

    it("blocks slots covered by a booking that started the day before", () => {
      // 23:00 Dec 13 to 9:30 Dec 14, New York.
      // As minutes since midnight this was { start: 1380, end: 570 }: inverted,
      // so the 9:00 slot used to slip through.
      const slots = generateSlots({
        ...seededMonday,
        bookings: [
          {
            startsAt: new Date("2026-12-14T04:00:00Z"),
            endsAt: new Date("2026-12-14T14:30:00Z"),
          },
        ],
      });

      // 9:00 is gone; 9:30 is the first slot, then the rest of the day.
      expect(slots[0].toISOString()).toBe("2026-12-14T14:30:00.000Z");
      expect(slots).toHaveLength(13);
    });

    it("blocks slots covered by a booking that runs past midnight", () => {
      // 16:00 Dec 14 to 01:00 Dec 15, New York.
      // As minutes this was { start: 960, end: 60 }: inverted again.
      const slots = generateSlots({
        ...seededMonday,
        bookings: [
          ...seededMonday.bookings,
          {
            startsAt: new Date("2026-12-14T21:00:00Z"),
            endsAt: new Date("2026-12-15T06:00:00Z"),
          },
        ],
      });

      // The seeded Monday minus 16:00 and 16:30.
      expect(iso(slots)).toEqual([
        "2026-12-14T16:00:00.000Z",
        "2026-12-14T16:30:00.000Z",
        "2026-12-14T18:00:00.000Z",
        "2026-12-14T18:30:00.000Z",
        "2026-12-14T19:00:00.000Z",
        "2026-12-14T19:30:00.000Z",
        "2026-12-14T20:00:00.000Z",
        "2026-12-14T20:30:00.000Z",
      ]);
    });
  });

  describe("blackouts", () => {
    it("returns no slots when a blackout ends on the date (end is inclusive)", () => {
      const slots = generateSlots({
        ...seededMonday,
        blackouts: [{ startDate: "2026-12-12", endDate: "2026-12-14" }],
      });
      expect(slots).toEqual([]);
    });

    it("returns no slots when a blackout starts on the date", () => {
      const slots = generateSlots({
        ...seededMonday,
        blackouts: [{ startDate: "2026-12-14", endDate: "2026-12-16" }],
      });
      expect(slots).toEqual([]);
    });

    it("ignores a blackout that ended the day before", () => {
      const slots = generateSlots({
        ...seededMonday,
        blackouts: [{ startDate: "2026-12-10", endDate: "2026-12-13" }],
      });
      expect(iso(slots)).toEqual(seededMondayExpected);
    });
  });

  describe("now", () => {
    it("hides slots that have already started", () => {
      // 13:15 New York: the 13:00 slot has started, 13:30 is the first one left.
      const slots = generateSlots({
        ...seededMonday,
        now: new Date("2026-12-14T18:15:00Z"),
      });
      expect(iso(slots)).toEqual([
        "2026-12-14T18:30:00.000Z",
        "2026-12-14T19:00:00.000Z",
        "2026-12-14T19:30:00.000Z",
        "2026-12-14T20:00:00.000Z",
        "2026-12-14T20:30:00.000Z",
        "2026-12-14T21:00:00.000Z",
        "2026-12-14T21:30:00.000Z",
      ]);
    });

    it("returns no slots for a day that is entirely in the past", () => {
      const slots = generateSlots({
        ...seededMonday,
        now: new Date("2026-12-15T00:00:00Z"),
      });
      expect(slots).toEqual([]);
    });
  });

  describe("daylight saving time", () => {
    // US clocks spring forward on Sunday, March 14, 2027.
    // The same 9:00 wall-clock time is 14:00Z the week before (EST, UTC-5)
    // and 13:00Z the week after (EDT, UTC-4).
    const morning = {
      ...seededMonday,
      availability: [{ startTime: "09:00:00", endTime: "10:00:00" }],
      bookings: [],
      now: new Date("2027-01-01T00:00:00Z"),
    };

    it("uses UTC-5 on the Monday before the change", () => {
      const slots = generateSlots({ ...morning, date: "2027-03-08" });
      expect(iso(slots)).toEqual([
        "2027-03-08T14:00:00.000Z",
        "2027-03-08T14:30:00.000Z",
      ]);
    });

    it("uses UTC-4 on the Monday after the change", () => {
      const slots = generateSlots({ ...morning, date: "2027-03-15" });
      expect(iso(slots)).toEqual([
        "2027-03-15T13:00:00.000Z",
        "2027-03-15T13:30:00.000Z",
      ]);
    });
  });
});

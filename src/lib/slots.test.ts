import { expect, describe, it } from "vitest";
import { slotsInRange } from "./slots";

describe("slotsInRange", () => {
  it("fills a range with 30-minute service slots with a 30-minute step", () => {
    expect(slotsInRange("09:00", "12:00", 30, 30)).toEqual([
      540, 570, 600, 630, 660, 690,
    ]);
  });

  it("fills a range with 60-minute service slots with a 30-minute step", () => {
    expect(slotsInRange("09:00", "12:00", 30, 60)).toEqual([
      540, 570, 600, 630, 660,
    ]);
  });

  it("fills a range with 45-minute service slots with a 15-minute step", () => {
    expect(slotsInRange("09:00", "12:00", 15, 45)).toEqual([
      540, 555, 570, 585, 600, 615, 630, 645, 660, 675,
    ]);
  });

  it("not enough time for slots", () => {
    expect(slotsInRange("09:00", "09:20", 30, 30)).toEqual([]);
  });
});

import { describe, expect, it } from "vitest";
import { adelaideNow, daysOf, minutesOf, openState } from "@/lib/hours";

const rows = [
  { days: "Monday – Friday", open: "7:00am", close: "5:00pm" },
  { days: "Saturday – Sunday", open: "7:00am", close: "5:00pm" },
];
// Thursday 26 November 2026
const at = (h: number, m = 0, day = 26) => new Date(2026, 10, day, h, m);

describe("opening hours", () => {
  it("reads day ranges, wrapping round the week", () => {
    expect(daysOf("Monday – Friday")).toEqual([1, 2, 3, 4, 5]);
    expect(daysOf("Saturday – Sunday")).toEqual([6, 0]);
    expect(daysOf("Friday – Monday")).toEqual([5, 6, 0, 1]);
    expect(daysOf("Tuesday")).toEqual([2]);
    expect(daysOf("Someday")).toEqual([]);
  });

  it("reads times", () => {
    expect(minutesOf("7:00am")).toBe(420);
    expect(minutesOf("12:30pm")).toBe(750);
    expect(minutesOf("12:00am")).toBe(0);
    expect(minutesOf("5:00pm")).toBe(1020);
  });

  it("says whether it is open now, and until when or when it opens", () => {
    expect(openState(rows, at(10, 15))).toMatchObject({ open: true, line: "Open now · until 5:00pm", today: 4 });
    expect(openState(rows, at(6, 30))).toMatchObject({ open: false, line: "Closed now · opens 7:00am" });
    expect(openState(rows, at(17, 0))).toMatchObject({ open: false, line: "Closed now · opens tomorrow 7:00am" });
    expect(openState([rows[0]], at(18, 0, 27))).toMatchObject({ open: false, line: "Closed now · opens Monday 7:00am" });
    // the parts, for lines worded differently
    expect(openState(rows, at(10, 15)).until).toBe("5:00pm");
    expect(openState(rows, at(17, 0)).opens).toEqual({ time: "7:00am", when: "tomorrow" });
    expect(openState(rows, at(6, 30)).opens).toEqual({ time: "7:00am", when: "" });
  });

  it("reads the time in Adelaide", () => {
    // 00:00 UTC on 1 December 2026 is 10:30am in Adelaide (ACDT, UTC+10:30)
    const a = adelaideNow(new Date(Date.UTC(2026, 11, 1, 0, 0)));
    expect([a.getDate(), a.getHours(), a.getMinutes()]).toEqual([1, 10, 30]);
  });
});

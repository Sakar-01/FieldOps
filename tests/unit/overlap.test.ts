import { describe, expect, it } from "vitest";
import { validateWindow } from "@/lib/domain/overlap";

const at = (time: string) => new Date(`2026-11-14T${time}:00Z`);
const win = (start: string, end: string) => ({ start: at(start), end: at(end) });

describe("validateWindow", () => {
  it("accepts 15 minutes to 12 hours", () => {
    expect(validateWindow(win("10:00", "10:15"))).toBeNull();
    expect(validateWindow(win("08:00", "20:00"))).toBeNull();
  });

  it("rejects an end before or equal to the start", () => {
    expect(validateWindow(win("10:00", "10:00"))).toMatch(/after the start/);
    expect(validateWindow(win("10:00", "09:00"))).toMatch(/after the start/);
  });

  it("rejects too short and too long jobs", () => {
    expect(validateWindow(win("10:00", "10:14"))).toMatch(/at least 15/);
    expect(validateWindow(win("08:00", "20:01"))).toMatch(/at most 12/);
  });
});

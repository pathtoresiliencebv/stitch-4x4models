import { expect, it } from "vitest";
import { shiftSeoTasks, slotUtc, localSlot } from "@/lib/seo-planning";

it("moves the tail across a weekend and Dutch summer time, latest first", () => {
  const tasks = ["24", "25", "26", "30"].map(id => ({
    id, title: id, status: "scheduled", scheduled_date: slotUtc("2027-03-" + id + "T09:00"),
  }));
  const moves = shiftSeoTasks([...tasks, { ...tasks[3], id: "done", status: "done" }],
    "25", slotUtc("2027-03-26T09:00"));
  expect(moves.map(move => [move.id, localSlot(move.time)])).toEqual([
    ["30", "2027-03-31T09:00"], ["26", "2027-03-29T09:00"], ["25", "2027-03-26T09:00"],
  ]);
  expect(moves[1].time).toBe("2027-03-29T07:00:00.000Z");
  expect(() => shiftSeoTasks(tasks, "25", slotUtc("2027-03-27T09:00"))).toThrow();
  expect(() => slotUtc("2027-03-28T02:30")).toThrow();
});

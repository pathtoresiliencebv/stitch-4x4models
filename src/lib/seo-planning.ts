import type { SeoTask } from "@/types/base44";

const amsterdam = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Amsterdam", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

export function localSlot(value: string) {
  return amsterdam.format(new Date(value)).replace(" ", "T");
}

export function slotUtc(local: string) {
  for (const offset of ["+01:00", "+02:00"]) {
    const instant = new Date(local + offset);
    if (Number.isFinite(+instant) && localSlot(instant.toISOString()) === local) return instant.toISOString();
  }
  throw Error("Dit tijdstip bestaat niet in Nederland.");
}

function workday(date: Date) {
  return date.getUTCDay() !== 0 && date.getUTCDay() !== 6;
}

export function shiftSeoTasks(tasks: SeoTask[], id: string, target: string) {
  const planned = tasks.filter(task => task.status === "scheduled" && task.scheduled_date);
  const original = planned.find(task => task.id === id)?.scheduled_date;
  if (!original || Date.parse(target) <= Date.parse(original)) return [{ id, time: target }];
  const day = new Date(localSlot(target).slice(0, 10));
  if (!workday(day)) throw Error("Kies een werkdag om de planning te verschuiven.");
  const moves = [{ id, time: target }];
  const later = planned.filter(task => Date.parse(task.scheduled_date!) > Date.parse(original))
    .sort((a, b) => Date.parse(a.scheduled_date!) - Date.parse(b.scheduled_date!));
  const cursor = new Date(localSlot(original).slice(0, 10));
  for (const task of later) {
    const slot = localSlot(task.scheduled_date!);
    const next = new Date(slot.slice(0, 10));
    let gap = 0;
    while (cursor < next) {
      cursor.setUTCDate(cursor.getUTCDate() + 1);
      if (workday(cursor)) gap++;
    }
    do {
      day.setUTCDate(day.getUTCDate() + 1);
      if (workday(day)) gap--;
    } while (gap > 0 || !workday(day));
    moves.push({ id: task.id, time: slotUtc(day.toISOString().slice(0, 10) + slot.slice(10)) });
  }
  return moves.reverse();
}

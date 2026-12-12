/* Parth's morning brief. Three things only, in fixed wording (no AI rewrite):
   1. today's calendar events
   2. a running reminder on Tuesday, Thursday and Sunday
   3. the daily strength reminder */
import { todayISO } from "./time";
import { googleConnected } from "./google";
import { listUpcoming, type CalEvent } from "./calendar";
import { strengthMorning } from "./strength";
import { addDaysISO } from "./training";
import { db } from "./supabase";

/** Run days: 0 = Sunday, 2 = Tuesday, 4 = Thursday. */
const RUN_DAYS: Record<number, string> = {
  2: "easy run",
  4: "tempo or speed session",
  0: "long run",
};

export function weekday(dateISO: string): number {
  return new Date(dateISO + "T00:00:00Z").getUTCDay();
}

export function runFor(dateISO: string): string | null {
  return RUN_DAYS[weekday(dateISO)] ?? null;
}

/** The IST calendar date an event starts on. */
function eventDate(e: CalEvent): string {
  if (e.allDay) return e.start.slice(0, 10);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(e.start));
}

/** Calendar lines for one date. Returns null when the calendar is not connected or fails. */
export async function calendarLines(dateISO: string, daysAhead: number): Promise<string[] | null> {
  try {
    if (!(await googleConnected())) return null;
    const events = (await listUpcoming(daysAhead)).filter((e) => eventDate(e) === dateISO);
    return events.map((e) => `   • ${e.allDay ? "All day" : e.time}: ${e.summary}`);
  } catch (e) {
    console.error("calendar failed:", e);
    return null;
  }
}

export async function buildBriefing(): Promise<string> {
  const today = todayISO();
  const lines = ["🌅 Good morning, Parth."];

  const cal = await calendarLines(today, 0);
  if (cal === null) lines.push("🗓️ Calendar: could not read it today.");
  else if (cal.length) lines.push("🗓️ Today:", ...cal);
  else lines.push("🗓️ Nothing on the calendar today.");

  const run = runFor(today);
  if (run) lines.push(`🏃 Run day: ${run}.`);

  const yesterday = addDaysISO(today, -1);
  const { data: habits } = await db().from("habit_logs").select("habit,done_on").gte("done_on", yesterday);
  lines.push(...(await strengthMorning(habits ?? [], yesterday, run)));
  return lines.join("\n");
}

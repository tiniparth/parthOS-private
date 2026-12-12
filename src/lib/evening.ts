/* Evening message (~9pm IST). Same three things as the morning brief:
   strength check for today, a heads-up if tomorrow is a run day, and
   tomorrow's calendar events. */
import { loadContext } from "./memory";
import { addDaysISO } from "./training";
import { strengthEvening } from "./strength";
import { runFor, calendarLines } from "./briefing";

export async function buildEvening(): Promise<string | null> {
  const ctx = await loadContext();
  const tomorrow = addDaysISO(ctx.today, 1);
  const lines: string[] = ["🌙 Evening check, Parth."];

  lines.push(...(await strengthEvening(ctx.habitLogs, ctx.today)));

  const run = runFor(tomorrow);
  if (run) lines.push(`🏃 Tomorrow is a run day: ${run}. Lay your kit out tonight.`);

  const cal = await calendarLines(tomorrow, 1);
  if (cal && cal.length) lines.push("🗓️ Tomorrow:", ...cal);

  return lines.join("\n");
}

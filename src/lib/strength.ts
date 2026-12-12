/* Daily strength-training lines for the morning briefing and the evening nudge.
   Details come from the Strength Coach site's log (read-only summary endpoint,
   shared STRENGTH_SECRET). Texting "did strength" still counts as done. */

const COACH_URL = "https://strength-coach-three.vercel.app";

type Habit = { habit: string; done_on: string };
type CoachSet = { ts: number; ex: string; dur: number; reps: number };

/** Did Parth log strength work on this date (chat or coach ping)? */
export function strengthOn(habitLogs: Habit[], dateISO: string): boolean {
  return habitLogs.some(
    (h) => h.done_on === dateISO && /strength|pull.?ups?|push.?ups?|dead.?hang|\bhangs?\b|plank/i.test(h.habit)
  );
}

/** Sets logged on the coach site for an IST date. null = could not read. */
async function coachSets(dateISO: string): Promise<CoachSet[] | null> {
  const secret = process.env.STRENGTH_SECRET;
  if (!secret) return null;
  try {
    const r = await fetch(`${COACH_URL}/api/summary?date=${dateISO}`, {
      headers: { "x-strength-secret": secret },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!r.ok) return null;
    const j = await r.json();
    return Array.isArray(j.sets) ? j.sets : null;
  } catch (e) {
    console.error("strength summary failed:", e);
    return null;
  }
}

const NAMES: Record<string, string> = { hang: "Dead hangs", pullup: "Pull-ups", pushup: "Push-ups", plank: "Plank" };
const secs = (s: number) => {
  const t = Math.round(s), m = Math.floor(t / 60), r = t % 60;
  return m ? (r ? `${m}m ${r}s` : `${m}m`) : `${r}s`;
};
const istHour = (ts: number) =>
  Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", hourCycle: "h23" }).format(new Date(ts)));
const istTime = (ts: number) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(ts));
const partOfDay = (h: number) => (h < 12 ? "morning" : h < 17 ? "afternoon" : h < 21 ? "evening" : "night");

/** "morning 08:52, night 22:36": one entry per session (a gap over an hour starts a new one). */
function sessions(sets: CoachSet[]): string {
  const starts: number[] = [];
  sets.forEach((s, i) => {
    if (i === 0 || s.ts - sets[i - 1].ts > 60 * 60 * 1000) starts.push(s.ts);
  });
  return starts.map((t) => `${partOfDay(istHour(t))} ${istTime(t)}`).join(", ");
}

/** One bullet per exercise. */
function detail(sets: CoachSet[]): string[] {
  const by: Record<string, CoachSet[]> = {};
  for (const s of sets) (by[s.ex] ??= []).push(s);
  return Object.entries(by).map(([ex, xs]) => {
    const name = NAMES[ex] || ex;
    const n = xs.length;
    const setWord = n === 1 ? "set" : "sets";
    const reps = xs.reduce((a, s) => a + (s.reps || 0), 0);
    const best = Math.max(...xs.map((s) => s.dur || 0));
    const total = xs.reduce((a, s) => a + (s.dur || 0), 0);
    if ((ex === "pullup" || ex === "pushup") && reps > 0) return `   • ${name}: ${reps} reps over ${n} ${setWord}`;
    return `   • ${name}: ${n} ${setWord}, best ${secs(best)}, ${secs(total)} total`;
  });
}

/** Lines describing one day's work. */
function dayBlock(label: string, sets: CoachSet[] | null, chatLogged: boolean): string[] {
  if (sets && sets.length) return [`💪 ${label}: done ✅ (${sessions(sets)})`, ...detail(sets)];
  if (chatLogged) return [`💪 ${label}: done ✅ (logged in chat, no sets on the coach)`];
  if (sets === null) return [`💪 ${label}: could not read the coach log.`];
  return [`💪 ${label}: nothing logged.`];
}

/** Morning: what happened yesterday (late-night sets included), then today's ask. */
export async function strengthMorning(habitLogs: Habit[], yesterdayISO: string, todaySession?: string | null): Promise<string[]> {
  const lines = dayBlock("Yesterday", await coachSets(yesterdayISO), strengthOn(habitLogs, yesterdayISO));
  const s = (todaySession || "").toLowerCase();
  if (/race day/.test(s)) lines.push("💪 Today: race day, skip it.");
  else if (/long run/.test(s)) lines.push("💪 Today: long run, so keep it light. Two dead hangs and one plank.");
  else lines.push(`💪 Today: 10 to 15 minutes. Dead hangs, band pull-ups, push-ups, plank. Coach: ${COACH_URL}`);
  return lines;
}

/** Evening: today's work so far, or a nudge. */
export async function strengthEvening(habitLogs: Habit[], todayISO: string): Promise<string[]> {
  const sets = await coachSets(todayISO);
  const chat = strengthOn(habitLogs, todayISO);
  if ((sets && sets.length) || chat) return dayBlock("Today", sets, chat);
  const head = sets === null ? "💪 Today: could not read the coach log." : "💪 Today: nothing logged yet.";
  return [`${head} Ten minutes before bed: hangs and push-ups. Coach: ${COACH_URL}`];
}

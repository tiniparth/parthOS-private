/* Daily strength-training reminder (dead hangs, band pull-ups, push-ups, planks).
   One line appended to the morning briefing and the evening nudge. Parth logs it
   like any habit ("did strength"), which turns the evening line into a tick. */

const COACH_URL = "https://strength-coach-three.vercel.app";

/** Did Parth log strength work on this date? */
export function strengthOn(habitLogs: { habit: string; done_on: string }[], dateISO: string): boolean {
  return habitLogs.some(
    (h) => h.done_on === dateISO && /strength|pull.?ups?|push.?ups?|dead.?hang|\bhangs?\b|plank/i.test(h.habit)
  );
}

/** Morning line. Lighter ask on long-run and race days. */
export function strengthMorning(todaySession?: string | null): string {
  const s = (todaySession || "").toLowerCase();
  if (/race day/.test(s)) return "💪 Strength: race day, skip it today.";
  if (/long run/.test(s)) return "💪 Strength: long run today, so keep it light. Two dead hangs and one plank.";
  return `💪 Strength: 10 to 15 minutes today. Dead hangs, band pull-ups, push-ups, plank. Coach: ${COACH_URL}`;
}

/** Evening line: a tick if logged, a nudge if not. */
export function strengthEvening(habitLogs: { habit: string; done_on: string }[], todayISO: string): string {
  if (strengthOn(habitLogs, todayISO)) return "💪 Strength: done today. Nice.";
  return `💪 Strength: not logged today. Ten minutes before bed: hangs and push-ups. Tell me "did strength" once done. Coach: ${COACH_URL}`;
}

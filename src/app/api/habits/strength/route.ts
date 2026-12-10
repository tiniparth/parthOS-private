import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { db } from "@/lib/supabase";
import { todayISO } from "@/lib/time";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Called by the Strength Coach site when it saves a set done today.
    Marks "strength" done for today (IST). Safe to call many times: never
    adds a second row and never un-marks. */
export async function POST(req: NextRequest) {
  const secret = process.env.STRENGTH_SECRET || "";
  const given = req.headers.get("x-strength-secret") || "";
  const ok = secret.length > 0 && given.length === secret.length &&
    timingSafeEqual(Buffer.from(given), Buffer.from(secret));
  if (!ok) return NextResponse.json({ ok: false }, { status: 401 });

  const sb = db();
  const today = todayISO();
  const { data, error } = await sb.from("habit_logs").select("id").eq("habit", "strength").eq("done_on", today).limit(1);
  if (error) return NextResponse.json({ ok: false, reason: error.message }, { status: 500 });
  if (!data || data.length === 0) {
    const ins = await sb.from("habit_logs").insert({ habit: "strength", done_on: today });
    if (ins.error) return NextResponse.json({ ok: false, reason: ins.error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, date: today });
}

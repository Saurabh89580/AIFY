import { NextResponse } from "next/server";

/** Answers with success so that the sender doesn't retry the request. */
export const skipPaused = () =>
  NextResponse.json({ success: true, skipped: "paused" });

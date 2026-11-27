import { NextResponse } from "next/server";
import { PhotoError } from "./orders";

export function photoError(error: unknown) {
  if (error instanceof PhotoError) return NextResponse.json({ error: error.message }, { status: error.status });
  console.error("[photo-animation]", error instanceof Error ? error.message : error);
  return NextResponse.json({ error: "unavailable" }, { status: 503 });
}

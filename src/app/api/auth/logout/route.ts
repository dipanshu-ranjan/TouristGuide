import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/authentication/auth";

export async function POST() {
  await clearSessionCookie();
  return NextResponse.json({ success: true });
}

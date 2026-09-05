import { NextRequest, NextResponse } from "next/server";
import { createOpenPromoSession, passwordsMatch, SESSION_COOKIE, SESSION_TTL } from "@/lib/openPromoAccess";

const allowedDestinations = new Set(["/work/openpromo", "/hr/work/openpromo"]);

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const password = formData.get("password");
  const next = formData.get("next");
  const destination = typeof next === "string" && allowedDestinations.has(next) ? next : "/work/openpromo";

  if (typeof password !== "string" || !passwordsMatch(password)) {
    return NextResponse.redirect(new URL(destination, request.url), 303);
  }

  const response = NextResponse.redirect(new URL(destination, request.url), 303);
  response.cookies.set({
    name: SESSION_COOKIE,
    value: createOpenPromoSession(),
    httpOnly: true,
    maxAge: SESSION_TTL,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
  return response;
}

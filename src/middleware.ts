import { NextRequest, NextResponse } from "next/server";
import { isValidSiteSession } from "./lib/siteAccess";

const ACCESS_PATH = "/access";
const ACCESS_API_PATH = "/api/site-access";
const PREVIEW_PATH = "/preview";
const ABOUT_PATH = "/about";
const ABOUT_PHOTO_PATHS = new Set([
  "/514d680ecbc8f49f2cd0527b63cf87c5.jpg",
  "/a10cc4a8bd13c770bbc63ec8813df604.jpg",
  "/b248dfaf4b13879cfc2979583f25e86d.jpg",
  "/2b1e547573eb590e4d56b8c9733f7047.jpg",
]);

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // Local development should always render the real portfolio, including its motion.
  if (process.env.NODE_ENV === "development") {
    return NextResponse.next();
  }

  if (
    pathname === ACCESS_PATH ||
    pathname === ACCESS_API_PATH ||
    pathname === PREVIEW_PATH ||
    pathname === ABOUT_PATH ||
    ABOUT_PHOTO_PATHS.has(pathname)
  ) {
    return NextResponse.next();
  }

  if (await isValidSiteSession(request.cookies.get("site_access")?.value)) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (pathname === "/") {
    const previewUrl = request.nextUrl.clone();
    previewUrl.pathname = PREVIEW_PATH;
    previewUrl.search = search;
    return NextResponse.rewrite(previewUrl);
  }

  const loginUrl = request.nextUrl.clone();
  loginUrl.pathname = ACCESS_PATH;
  loginUrl.search = "";
  loginUrl.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};

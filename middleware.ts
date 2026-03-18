import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Produção + NEXT_PUBLIC_SITE_URL: redireciona para um único host canônico (HTTPS, www vs não-www).
 * Ignora *.vercel.app e localhost. Configure o domínio exato em NEXT_PUBLIC_SITE_URL (ex.: https://uap.report).
 */
export function middleware(request: NextRequest) {
  try {
    const site = process.env.NEXT_PUBLIC_SITE_URL?.trim();
    if (!site || process.env.VERCEL_ENV !== "production") {
      return NextResponse.next();
    }

    let canonicalHost: string;
    try {
      canonicalHost = new URL(site).hostname.toLowerCase();
    } catch {
      return NextResponse.next();
    }
    if (!canonicalHost) {
      return NextResponse.next();
    }

    const xf = request.headers.get("x-forwarded-host");
    const fromForwarded = xf?.split(",")?.[0]?.trim()?.split(":")?.[0]?.toLowerCase();
    const rawHost =
      fromForwarded ||
      request.headers.get("host")?.split(":")[0]?.toLowerCase() ||
      "";
    if (!rawHost || rawHost === "localhost" || rawHost.startsWith("127.")) {
      return NextResponse.next();
    }
    if (rawHost.endsWith(".vercel.app")) {
      return NextResponse.next();
    }
    if (rawHost === canonicalHost) {
      return NextResponse.next();
    }

    const url = request.nextUrl.clone();
    url.hostname = canonicalHost;
    url.protocol = "https:";
    return NextResponse.redirect(url, 308);
  } catch {
    return NextResponse.next();
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};

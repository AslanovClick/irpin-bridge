import { NextResponse, type NextRequest } from "next/server";
import { SETUP_COOKIE, isSetupRequestAllowed } from "@/server/setupGate";

/** Створення першого адміністратора — лише за секретним посиланням (див. src/server/setupGate.ts) */
export function proxy(request: NextRequest) {
  const { allow, setCookie } = isSetupRequestAllowed({
    pathname: request.nextUrl.pathname,
    searchParams: request.nextUrl.searchParams,
    cookie: request.cookies.get(SETUP_COOKIE)?.value,
    token: process.env.ADMIN_SETUP_TOKEN,
  });
  if (!allow) return new NextResponse(null, { status: 404 });
  const response = NextResponse.next();
  if (setCookie) {
    response.cookies.set(SETUP_COOKIE, request.nextUrl.searchParams.get("setup") ?? "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 3600,
    });
  }
  return response;
}

// Широкий matcher: Payload приймає /api/users/First-Register тощо, точне порівняння робить setupGate
export const config = {
  matcher: ["/admin/:path*", "/api/:path*"],
};

import { NextResponse, type NextRequest } from "next/server";

/** 데모는 로그인 없이 공개. /login은 홈으로 보낸다. */
export function proxy(req: NextRequest) {
  if (req.nextUrl.pathname === "/login") return NextResponse.redirect(new URL("/", req.url));
  return NextResponse.next();
}
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };

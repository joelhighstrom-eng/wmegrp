import { NextRequest, NextResponse } from "next/server";

// Password-protects /admin with HTTP Basic Auth.
export function middleware(req: NextRequest) {
  const user = process.env.ADMIN_USER;
  const pass = process.env.ADMIN_PASSWORD;
  const header = req.headers.get("authorization");

  if (user && pass && header?.startsWith("Basic ")) {
    const [u, p] = atob(header.slice(6)).split(":");
    if (u === user && p === pass) return NextResponse.next();
  }
  return new NextResponse("Authentication required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="WME Admin"' },
  });
}

export const config = { matcher: ["/admin/:path*"] };

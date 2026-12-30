import { NextResponse, type NextRequest } from "next/server";

// Legacy Next.js middleware — migrate to Next.js 16 request interception convention.
export function middleware(request: NextRequest) {
  void request;
  return NextResponse.next();
}

export const config = {
  matcher: ["/api/:path*"],
};

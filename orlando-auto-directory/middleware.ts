import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// The site is English by default: "/" goes to "/en". Spanish and Portuguese live at /es and /pt.
export function middleware(request: NextRequest) {
  return NextResponse.redirect(new URL("/en", request.url));
}

export const config = { matcher: ["/"] };

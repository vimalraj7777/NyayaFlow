import { NextResponse, type NextRequest } from "next/server";

const ROLE_COOKIE = "nyayaflow.role";

const PUBLIC_PATHS = ["/", "/auth/login", "/auth/signup", "/auth/forgot-password", "/auth/verify", "/legal/terms", "/legal/privacy"];

const ROLE_GATES: Array<{ prefix: string; roles: string[] }> = [
  { prefix: "/admin", roles: ["SUPER_ADMIN", "ADMIN"] },
  { prefix: "/judge", roles: ["JUDGE"] },
  { prefix: "/advocate", roles: ["LAWYER"] },
  { prefix: "/litigant", roles: ["LITIGANT"] },
];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const role = req.cookies.get(ROLE_COOKIE)?.value ?? null;

  if (PUBLIC_PATHS.includes(pathname)) {
    if (role && pathname.startsWith("/auth/")) {
      const url = req.nextUrl.clone();
      url.pathname = "/dashboard";
      url.search = "";
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  const gate = ROLE_GATES.find((g) => pathname === g.prefix || pathname.startsWith(`${g.prefix}/`));
  if (gate) {
    if (!role || !gate.roles.includes(role)) {
      const url = req.nextUrl.clone();
      url.pathname = role ? "/dashboard" : "/auth/login";
      url.search = "";
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  if (!role) {
    const url = req.nextUrl.clone();
    url.pathname = "/auth/login";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api|.*\\..*).*)"],
};

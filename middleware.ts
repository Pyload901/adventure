import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { jwtVerify } from "jose"

const JWT_SECRET = process.env.JWT_SECRET || "adventure-works-secret-key"
const secret = new TextEncoder().encode(JWT_SECRET)

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  const publicRoutes = ["/", "/login"]
  const publicPaths = ["/api/auth/login", "/api/auth/logout", "/_next/", "/favicon.ico", "/images/"]

  // Allow public routes and paths
  if (publicRoutes.includes(pathname) || publicPaths.some((path) => pathname.startsWith(path))) {
    return NextResponse.next()
  }

  // Check for authentication token
  const token = request.cookies.get("auth-token")?.value

  if (!token) {
    if (pathname !== "/login") {
      return NextResponse.redirect(new URL("/login", request.url))
    }
    return NextResponse.next()
  }

  try {
    const { payload } = await jwtVerify(token, secret)

    // Add user info to headers for API routes
    const requestHeaders = new Headers(request.headers)
    requestHeaders.set("x-user-id", payload.id?.toString() || "")
    requestHeaders.set("x-user-role", payload.role?.toString() || "")
    requestHeaders.set("x-user-email", payload.email?.toString() || "")

    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    })
  } catch (error) {
    console.log("[v0] JWT verification failed:", error)
    const response = pathname !== "/login" ? NextResponse.redirect(new URL("/login", request.url)) : NextResponse.next()
    response.cookies.delete("auth-token")
    return response
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|images).*)"],
}

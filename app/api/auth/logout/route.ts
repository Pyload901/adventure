import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/database"

export async function POST(request: NextRequest) {
  try {
    const userId = request.headers.get("x-user-id")

    if (userId) {
      try {
        const db = getDatabase()
        db.prepare(`
          INSERT INTO audit_logs (user_id, action, description, ip_address, user_agent)
          VALUES (?, ?, ?, ?, ?)
        `).run(
          Number.parseInt(userId),
          "logout",
          "User logged out",
          request.headers.get("x-forwarded-for") || "unknown",
          request.headers.get("user-agent") || "unknown",
        )
      } catch (auditError) {
        console.error("Audit log error:", auditError)
        // Continue with logout even if audit fails
      }
    }

    const response = NextResponse.json(
      { success: true },
      {
        headers: {
          "Content-Type": "application/json",
        },
      },
    )

    response.cookies.set("auth-token", "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 0,
      path: "/",
    })

    return response
  } catch (error) {
    console.error("Logout error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      {
        status: 500,
        headers: {
          "Content-Type": "application/json",
        },
      },
    )
  }
}

import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/database"

export async function GET(request: NextRequest) {
  try {
    const userId = request.headers.get("x-user-id")
    const userRole = request.headers.get("x-user-role")
    const userEmail = request.headers.get("x-user-email")

    console.log("[v0] Auth headers received:", { userId, userRole, userEmail })

    if (!userId) {
      console.log("[v0] No userId header found, returning 401")
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    let db
    try {
      db = getDatabase()
    } catch (dbError) {
      console.error("Database connection error:", dbError)
      return NextResponse.json({ error: "Database unavailable" }, { status: 503 })
    }

    const user = db
      .prepare(`
      SELECT u.id, u.name, u.email, r.name as role
      FROM users u
      JOIN roles r ON u.role_id = r.id
      WHERE u.id = ? AND u.active = 1
    `)
      .get(Number.parseInt(userId)) as any

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    return NextResponse.json(
      {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      {
        headers: {
          "Content-Type": "application/json",
        },
      },
    )
  } catch (error) {
    console.error("Get user error:", error)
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

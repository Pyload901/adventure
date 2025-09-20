import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/database"

export async function GET(request: NextRequest) {
  try {
    const userRole = request.headers.get("x-user-role")

    if (userRole !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const db = getDatabase()
    const roles = db
      .prepare(`
      SELECT id, name, description
      FROM roles
      ORDER BY name
    `)
      .all()

    return NextResponse.json(roles)
  } catch (error) {
    console.error("Get roles error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

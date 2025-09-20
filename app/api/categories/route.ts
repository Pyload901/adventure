import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/database"

export async function GET(request: NextRequest) {
  try {
    const userRole = request.headers.get("x-user-role")

    if (!["admin", "bodega", "vendedor"].includes(userRole || "")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const db = getDatabase()
    const categories = db
      .prepare(`
      SELECT * FROM categories 
      WHERE active = 1 
      ORDER BY name
    `)
      .all()

    return NextResponse.json(categories)
  } catch (error) {
    console.error("Get categories error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const userRole = request.headers.get("x-user-role")
    const currentUserId = request.headers.get("x-user-id")

    if (userRole !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const { name, description } = await request.json()

    if (!name) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 })
    }

    const db = getDatabase()

    const result = db
      .prepare(`
      INSERT INTO categories (name, description)
      VALUES (?, ?)
    `)
      .run(name, description || null)

    // Log category creation
    db.prepare(`
      INSERT INTO audit_logs (user_id, action, table_name, record_id, description)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      Number.parseInt(currentUserId!),
      "create_category",
      "categories",
      result.lastInsertRowid,
      `Created category: ${name}`,
    )

    return NextResponse.json({
      success: true,
      id: result.lastInsertRowid,
    })
  } catch (error) {
    console.error("Create category error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

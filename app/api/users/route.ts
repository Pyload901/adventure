import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/database"
import { hashPassword } from "@/lib/auth"

export async function GET(request: NextRequest) {
  try {
    const userRole = request.headers.get("x-user-role")

    if (userRole !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const db = getDatabase()
    const users = db
      .prepare(`
      SELECT u.id, u.name, u.email, u.active, u.created_at, r.name as role
      FROM users u
      JOIN roles r ON u.role_id = r.id
      ORDER BY u.created_at DESC
    `)
      .all()

    return NextResponse.json(users)
  } catch (error) {
    console.error("Get users error:", error)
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

    const { name, email, password, role_id } = await request.json()

    if (!name || !email || !password || !role_id) {
      return NextResponse.json({ error: "All fields are required" }, { status: 400 })
    }

    const db = getDatabase()

    // Check if email already exists
    const existingUser = db.prepare("SELECT id FROM users WHERE email = ?").get(email)
    if (existingUser) {
      return NextResponse.json({ error: "Email already exists" }, { status: 400 })
    }

    const passwordHash = await hashPassword(password)

    const result = db
      .prepare(`
      INSERT INTO users (name, email, password_hash, role_id)
      VALUES (?, ?, ?, ?)
    `)
      .run(name, email, passwordHash, role_id)

    // Log user creation
    db.prepare(`
      INSERT INTO audit_logs (user_id, action, table_name, record_id, description)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      Number.parseInt(currentUserId!),
      "create_user",
      "users",
      result.lastInsertRowid,
      `Created user: ${name} (${email})`,
    )

    return NextResponse.json({
      success: true,
      id: result.lastInsertRowid,
    })
  } catch (error) {
    console.error("Create user error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

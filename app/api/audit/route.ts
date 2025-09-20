import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/database"

export async function GET(request: NextRequest) {
  try {
    const userRole = request.headers.get("x-user-role")

    if (!["admin", "auditor"].includes(userRole || "")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const page = Number.parseInt(searchParams.get("page") || "1")
    const limit = Number.parseInt(searchParams.get("limit") || "50")
    const offset = (page - 1) * limit
    const action = searchParams.get("action")
    const userId = searchParams.get("user_id")
    const startDate = searchParams.get("start_date")
    const endDate = searchParams.get("end_date")

    const db = getDatabase()

    let query = `
      SELECT 
        al.id,
        al.created_at,
        al.action,
        al.table_name,
        al.record_id,
        al.description,
        al.old_values,
        al.new_values,
        al.ip_address,
        u.name as user_name,
        u.email as user_email
      FROM audit_logs al
      JOIN users u ON al.user_id = u.id
      WHERE 1=1
    `
    const params: any[] = []

    if (action) {
      query += " AND al.action = ?"
      params.push(action)
    }

    if (userId) {
      query += " AND al.user_id = ?"
      params.push(Number.parseInt(userId))
    }

    if (startDate && endDate) {
      query += " AND DATE(al.created_at) BETWEEN ? AND ?"
      params.push(startDate, endDate)
    }

    query += " ORDER BY al.created_at DESC LIMIT ? OFFSET ?"
    params.push(limit, offset)

    const logs = db.prepare(query).all(...params)

    // Get total count for pagination
    let countQuery = `
      SELECT COUNT(*) as total
      FROM audit_logs al
      WHERE 1=1
    `
    const countParams: any[] = []

    if (action) {
      countQuery += " AND al.action = ?"
      countParams.push(action)
    }

    if (userId) {
      countQuery += " AND al.user_id = ?"
      countParams.push(Number.parseInt(userId))
    }

    if (startDate && endDate) {
      countQuery += " AND DATE(al.created_at) BETWEEN ? AND ?"
      countParams.push(startDate, endDate)
    }

    const totalResult = db.prepare(countQuery).get(...countParams) as any
    const total = totalResult.total

    return NextResponse.json({
      logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error("Get audit logs error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

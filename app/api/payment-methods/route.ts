import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/database"

export async function GET(request: NextRequest) {
  try {
    const userRole = request.headers.get("x-user-role")

    if (!["admin", "vendedor", "bodega"].includes(userRole || "")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const db = getDatabase()
    const paymentMethods = db
      .prepare(`
      SELECT * FROM payment_methods 
      WHERE active = 1 
      ORDER BY name
    `)
      .all()

    return NextResponse.json(paymentMethods)
  } catch (error) {
    console.error("Get payment methods error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

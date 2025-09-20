import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/database"

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const userRole = request.headers.get("x-user-role")
    const userId = request.headers.get("x-user-id")

    if (!["admin", "vendedor", "auditor"].includes(userRole || "")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const db = getDatabase()

    // Get sale with details
    const sale = db
      .prepare(`
      SELECT s.*, u.name as user_name, pm.name as payment_method_name
      FROM sales s
      JOIN users u ON s.user_id = u.id
      JOIN payment_methods pm ON s.payment_method_id = pm.id
      WHERE s.id = ?
    `)
      .get(params.id) as any

    if (!sale) {
      return NextResponse.json({ error: "Sale not found" }, { status: 404 })
    }

    // Check if user can access this sale
    if (userRole === "vendedor" && sale.user_id !== Number.parseInt(userId!)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Get sale details
    const details = db
      .prepare(`
      SELECT sd.*, p.name as product_name, p.sku
      FROM sale_details sd
      JOIN products p ON sd.product_id = p.id
      WHERE sd.sale_id = ?
      ORDER BY sd.id
    `)
      .all(params.id)

    return NextResponse.json({
      ...sale,
      details,
    })
  } catch (error) {
    console.error("Get sale error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/database"

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const userRole = request.headers.get("x-user-role")
    const currentUserId = request.headers.get("x-user-id")

    if (!["admin", "bodega"].includes(userRole || "")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const { adjustment, notes } = await request.json()

    if (!adjustment || adjustment === 0) {
      return NextResponse.json({ error: "Stock adjustment is required" }, { status: 400 })
    }

    const db = getDatabase()

    // Get current product stock
    const product = db.prepare("SELECT name, stock FROM products WHERE id = ?").get(params.id) as any

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 })
    }

    const previousStock = product.stock
    const newStock = previousStock + adjustment

    if (newStock < 0) {
      return NextResponse.json({ error: "Stock cannot be negative" }, { status: 400 })
    }

    // Update product stock
    db.prepare("UPDATE products SET stock = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(newStock, params.id)

    // Record stock movement
    db.prepare(`
      INSERT INTO stock_movements (product_id, movement_type, quantity, previous_stock, new_stock, reference_type, notes, user_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(params.id, "adjustment", adjustment, previousStock, newStock, "manual", notes || null, currentUserId)

    // Log stock adjustment
    db.prepare(`
      INSERT INTO audit_logs (user_id, action, table_name, record_id, description)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      Number.parseInt(currentUserId!),
      "stock_adjustment",
      "products",
      params.id,
      `Stock adjustment for ${product.name}: ${adjustment > 0 ? "+" : ""}${adjustment} (${previousStock} → ${newStock})`,
    )

    return NextResponse.json({
      success: true,
      previousStock,
      newStock,
    })
  } catch (error) {
    console.error("Stock adjustment error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

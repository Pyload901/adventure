import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/database"

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const userRole = request.headers.get("x-user-role")

    if (!["admin", "bodega", "vendedor"].includes(userRole || "")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const db = getDatabase()
    const product = db
      .prepare(`
      SELECT p.*, c.name as category_name
      FROM products p
      JOIN categories c ON p.category_id = c.id
      WHERE p.id = ?
    `)
      .get(params.id)

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 })
    }

    return NextResponse.json(product)
  } catch (error) {
    console.error("Get product error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const userRole = request.headers.get("x-user-role")
    const currentUserId = request.headers.get("x-user-id")

    if (!["admin", "bodega"].includes(userRole || "")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const { name, sku, description, category_id, price, cost, min_stock } = await request.json()

    if (!name || !category_id || !price) {
      return NextResponse.json({ error: "Name, category, and price are required" }, { status: 400 })
    }

    if (price <= 0) {
      return NextResponse.json({ error: "Price must be positive" }, { status: 400 })
    }

    const db = getDatabase()

    // Get current product data for audit
    const currentProduct = db.prepare("SELECT * FROM products WHERE id = ?").get(params.id) as any

    if (!currentProduct) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 })
    }

    // Check if SKU already exists (excluding current product)
    if (sku && sku !== currentProduct.sku) {
      const existingProduct = db.prepare("SELECT id FROM products WHERE sku = ? AND id != ?").get(sku, params.id)
      if (existingProduct) {
        return NextResponse.json({ error: "SKU already exists" }, { status: 400 })
      }
    }

    db.prepare(`
      UPDATE products 
      SET name = ?, sku = ?, description = ?, category_id = ?, price = ?, cost = ?, min_stock = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(name, sku || null, description || null, category_id, price, cost || 0, min_stock || 0, params.id)

    // Log product update
    db.prepare(`
      INSERT INTO audit_logs (user_id, action, table_name, record_id, old_values, new_values, description)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      Number.parseInt(currentUserId!),
      "update_product",
      "products",
      params.id,
      JSON.stringify({
        name: currentProduct.name,
        price: currentProduct.price,
        cost: currentProduct.cost,
      }),
      JSON.stringify({ name, price, cost }),
      `Updated product: ${name}`,
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Update product error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const userRole = request.headers.get("x-user-role")
    const currentUserId = request.headers.get("x-user-id")

    if (userRole !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const db = getDatabase()

    // Get product name for audit
    const product = db.prepare("SELECT name FROM products WHERE id = ?").get(params.id) as any

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 })
    }

    // Soft delete (mark as inactive)
    db.prepare("UPDATE products SET active = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(params.id)

    // Log product deletion
    db.prepare(`
      INSERT INTO audit_logs (user_id, action, table_name, record_id, description)
      VALUES (?, ?, ?, ?, ?)
    `).run(Number.parseInt(currentUserId!), "delete_product", "products", params.id, `Deleted product: ${product.name}`)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Delete product error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

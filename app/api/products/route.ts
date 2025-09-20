import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/database"

export async function GET(request: NextRequest) {
  try {
    const userRole = request.headers.get("x-user-role")

    if (!["admin", "bodega", "vendedor"].includes(userRole || "")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const category = searchParams.get("category")
    const search = searchParams.get("search")
    const active = searchParams.get("active") !== "false"

    const db = getDatabase()
    let query = `
      SELECT p.*, c.name as category_name
      FROM products p
      JOIN categories c ON p.category_id = c.id
      WHERE p.active = ?
    `
    const params: any[] = [active ? 1 : 0]

    if (category) {
      query += " AND p.category_id = ?"
      params.push(category)
    }

    if (search) {
      query += " AND (p.name LIKE ? OR p.sku LIKE ? OR p.description LIKE ?)"
      const searchTerm = `%${search}%`
      params.push(searchTerm, searchTerm, searchTerm)
    }

    query += " ORDER BY p.name"

    const products = db.prepare(query).all(...params)

    return NextResponse.json(products)
  } catch (error) {
    console.error("Get products error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const userRole = request.headers.get("x-user-role")
    const currentUserId = request.headers.get("x-user-id")

    if (!["admin", "bodega"].includes(userRole || "")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const { name, sku, description, category_id, price, cost, stock, min_stock } = await request.json()

    if (!name || !category_id || !price) {
      return NextResponse.json({ error: "Name, category, and price are required" }, { status: 400 })
    }

    if (price <= 0) {
      return NextResponse.json({ error: "Price must be positive" }, { status: 400 })
    }

    const db = getDatabase()

    // Check if SKU already exists
    if (sku) {
      const existingProduct = db.prepare("SELECT id FROM products WHERE sku = ?").get(sku)
      if (existingProduct) {
        return NextResponse.json({ error: "SKU already exists" }, { status: 400 })
      }
    }

    const result = db
      .prepare(`
      INSERT INTO products (name, sku, description, category_id, price, cost, stock, min_stock)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `)
      .run(name, sku || null, description || null, category_id, price, cost || 0, stock || 0, min_stock || 0)

    // Log product creation
    db.prepare(`
      INSERT INTO audit_logs (user_id, action, table_name, record_id, description)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      Number.parseInt(currentUserId!),
      "create_product",
      "products",
      result.lastInsertRowid,
      `Created product: ${name}`,
    )

    return NextResponse.json({
      success: true,
      id: result.lastInsertRowid,
    })
  } catch (error) {
    console.error("Create product error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

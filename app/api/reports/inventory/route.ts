import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/database"

export async function GET(request: NextRequest) {
  try {
    const userRole = request.headers.get("x-user-role")

    if (!["admin", "bodega", "auditor"].includes(userRole || "")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const reportType = searchParams.get("type") || "current_stock"
    const startDate = searchParams.get("start_date")
    const endDate = searchParams.get("end_date")

    const db = getDatabase()

    let query = ""
    const params: any[] = []

    switch (reportType) {
      case "current_stock":
        query = `
          SELECT 
            p.id,
            p.name,
            p.sku,
            c.name as category_name,
            p.stock,
            p.min_stock,
            p.price,
            p.cost,
            (p.stock * p.cost) as inventory_value,
            CASE 
              WHEN p.stock <= 0 THEN 'Sin Stock'
              WHEN p.stock <= p.min_stock THEN 'Stock Bajo'
              ELSE 'Normal'
            END as status
          FROM products p
          JOIN categories c ON p.category_id = c.id
          WHERE p.active = 1
          ORDER BY p.name
        `
        break

      case "low_stock":
        query = `
          SELECT 
            p.id,
            p.name,
            p.sku,
            c.name as category_name,
            p.stock,
            p.min_stock,
            p.price
          FROM products p
          JOIN categories c ON p.category_id = c.id
          WHERE p.active = 1 AND p.stock <= p.min_stock
          ORDER BY p.stock ASC
        `
        break

      case "stock_movements":
        query = `
          SELECT 
            sm.created_at,
            p.name as product_name,
            p.sku,
            sm.movement_type,
            sm.quantity,
            sm.previous_stock,
            sm.new_stock,
            sm.notes,
            u.name as user_name
          FROM stock_movements sm
          JOIN products p ON sm.product_id = p.id
          JOIN users u ON sm.user_id = u.id
          WHERE 1=1
        `
        if (startDate && endDate) {
          query += " AND DATE(sm.created_at) BETWEEN ? AND ?"
          params.push(startDate, endDate)
        }
        query += " ORDER BY sm.created_at DESC LIMIT 500"
        break

      case "inventory_value":
        query = `
          SELECT 
            c.name as category_name,
            COUNT(p.id) as product_count,
            SUM(p.stock) as total_units,
            SUM(p.stock * p.cost) as inventory_value,
            SUM(p.stock * p.price) as retail_value
          FROM products p
          JOIN categories c ON p.category_id = c.id
          WHERE p.active = 1
          GROUP BY c.id
          ORDER BY inventory_value DESC
        `
        break

      default:
        return NextResponse.json({ error: "Invalid report type" }, { status: 400 })
    }

    const results = db.prepare(query).all(...params)

    return NextResponse.json(results)
  } catch (error) {
    console.error("Inventory report error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

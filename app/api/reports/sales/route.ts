import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/database"

export async function GET(request: NextRequest) {
  try {
    const userRole = request.headers.get("x-user-role")

    if (!["admin", "auditor"].includes(userRole || "")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get("start_date")
    const endDate = searchParams.get("end_date")
    const reportType = searchParams.get("type") || "daily"

    const db = getDatabase()

    let query = ""
    const params: any[] = []

    switch (reportType) {
      case "daily":
        query = `
          SELECT 
            DATE(s.created_at) as date,
            COUNT(*) as total_sales,
            SUM(s.subtotal) as subtotal,
            SUM(s.tax_amount) as tax_amount,
            SUM(s.discount_amount) as discount_amount,
            SUM(s.total) as total
          FROM sales s
          WHERE s.status = 'completed'
        `
        if (startDate && endDate) {
          query += " AND DATE(s.created_at) BETWEEN ? AND ?"
          params.push(startDate, endDate)
        }
        query += " GROUP BY DATE(s.created_at) ORDER BY DATE(s.created_at) DESC"
        break

      case "by_product":
        query = `
          SELECT 
            p.name as product_name,
            p.sku,
            c.name as category_name,
            SUM(sd.quantity) as total_quantity,
            SUM(sd.subtotal) as total_revenue,
            AVG(sd.unit_price) as avg_price
          FROM sale_details sd
          JOIN products p ON sd.product_id = p.id
          JOIN categories c ON p.category_id = c.id
          JOIN sales s ON sd.sale_id = s.id
          WHERE s.status = 'completed'
        `
        if (startDate && endDate) {
          query += " AND DATE(s.created_at) BETWEEN ? AND ?"
          params.push(startDate, endDate)
        }
        query += " GROUP BY p.id ORDER BY total_revenue DESC"
        break

      case "by_user":
        query = `
          SELECT 
            u.name as user_name,
            COUNT(*) as total_sales,
            SUM(s.total) as total_revenue,
            AVG(s.total) as avg_sale_amount
          FROM sales s
          JOIN users u ON s.user_id = u.id
          WHERE s.status = 'completed'
        `
        if (startDate && endDate) {
          query += " AND DATE(s.created_at) BETWEEN ? AND ?"
          params.push(startDate, endDate)
        }
        query += " GROUP BY u.id ORDER BY total_revenue DESC"
        break

      default:
        return NextResponse.json({ error: "Invalid report type" }, { status: 400 })
    }

    const results = db.prepare(query).all(...params)

    return NextResponse.json(results)
  } catch (error) {
    console.error("Sales report error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

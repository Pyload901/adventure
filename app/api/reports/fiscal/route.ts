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
    const reportType = searchParams.get("type") || "dte_summary"

    const db = getDatabase()

    let query = ""
    const params: any[] = []

    switch (reportType) {
      case "dte_summary":
        query = `
          SELECT 
            d.document_type,
            d.status,
            COUNT(*) as count,
            SUM(s.subtotal) as total_subtotal,
            SUM(s.tax_amount) as total_tax,
            SUM(s.total) as total_amount
          FROM dte_documents d
          JOIN sales s ON d.sale_id = s.id
          WHERE 1=1
        `
        if (startDate && endDate) {
          query += " AND DATE(d.issued_at) BETWEEN ? AND ?"
          params.push(startDate, endDate)
        }
        query += " GROUP BY d.document_type, d.status ORDER BY d.document_type, d.status"
        break

      case "tax_summary":
        query = `
          SELECT 
            DATE(s.created_at) as date,
            SUM(s.subtotal) as taxable_amount,
            SUM(s.tax_amount) as tax_collected,
            COUNT(*) as transactions
          FROM sales s
          WHERE s.status = 'completed'
        `
        if (startDate && endDate) {
          query += " AND DATE(s.created_at) BETWEEN ? AND ?"
          params.push(startDate, endDate)
        }
        query += " GROUP BY DATE(s.created_at) ORDER BY DATE(s.created_at) DESC"
        break

      case "dte_list":
        query = `
          SELECT 
            d.document_number,
            d.document_type,
            d.uuid,
            d.status,
            d.issued_at,
            d.approved_at,
            s.sale_number,
            s.customer_name,
            s.customer_nit,
            s.total
          FROM dte_documents d
          JOIN sales s ON d.sale_id = s.id
          WHERE 1=1
        `
        if (startDate && endDate) {
          query += " AND DATE(d.issued_at) BETWEEN ? AND ?"
          params.push(startDate, endDate)
        }
        query += " ORDER BY d.issued_at DESC"
        break

      default:
        return NextResponse.json({ error: "Invalid report type" }, { status: 400 })
    }

    const results = db.prepare(query).all(...params)

    return NextResponse.json(results)
  } catch (error) {
    console.error("Fiscal report error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

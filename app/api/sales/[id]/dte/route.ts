import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/database"
import { DTEGenerator } from "@/lib/dte-generator"

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const userRole = request.headers.get("x-user-role")
    const userId = request.headers.get("x-user-id")

    if (!["admin", "vendedor"].includes(userRole || "")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const db = getDatabase()
    const dteGenerator = new DTEGenerator()

    // Check if DTE already exists
    const existingDTE = await dteGenerator.getDTEBySale(Number.parseInt(params.id))
    if (existingDTE) {
      return NextResponse.json({ error: "DTE already exists for this sale" }, { status: 400 })
    }

    // Get sale data
    const sale = db
      .prepare(`
      SELECT s.*, u.name as user_name
      FROM sales s
      JOIN users u ON s.user_id = u.id
      WHERE s.id = ?
    `)
      .get(params.id) as any

    if (!sale) {
      return NextResponse.json({ error: "Sale not found" }, { status: 404 })
    }

    // Get sale details
    const details = db
      .prepare(`
      SELECT sd.*, p.name as product_name
      FROM sale_details sd
      JOIN products p ON sd.product_id = p.id
      WHERE sd.sale_id = ?
    `)
      .all(params.id) as any[]

    // Prepare DTE data
    const dteData = {
      saleId: sale.id,
      saleNumber: sale.sale_number,
      customerName: sale.customer_name,
      customerNit: sale.customer_nit,
      customerAddress: sale.customer_address,
      subtotal: sale.subtotal,
      taxAmount: sale.tax_amount,
      total: sale.total,
      items: details.map((detail) => ({
        product_name: detail.product_name,
        quantity: detail.quantity,
        unit_price: detail.unit_price,
        discount_amount: detail.discount_amount,
        subtotal: detail.subtotal,
      })),
      userId: Number.parseInt(userId!),
    }

    // Generate DTE
    const result = await dteGenerator.generateDTE(dteData)

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 })
    }

    return NextResponse.json({
      success: true,
      dte_id: result.dteId,
      document_number: result.documentNumber,
      uuid: result.uuid,
    })
  } catch (error) {
    console.error("Generate DTE error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const userRole = request.headers.get("x-user-role")

    if (!["admin", "vendedor", "auditor"].includes(userRole || "")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const dteGenerator = new DTEGenerator()
    const dte = await dteGenerator.getDTEBySale(Number.parseInt(params.id))

    if (!dte) {
      return NextResponse.json({ error: "DTE not found" }, { status: 404 })
    }

    return NextResponse.json(dte)
  } catch (error) {
    console.error("Get DTE error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

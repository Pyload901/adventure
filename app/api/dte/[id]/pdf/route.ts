import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/database"
import { DTEGenerator } from "@/lib/dte-generator"
import { PDFGenerator } from "@/lib/pdf-generator"

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const userRole = request.headers.get("x-user-role")

    if (!["admin", "vendedor", "auditor"].includes(userRole || "")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const db = getDatabase()
    const dteGenerator = new DTEGenerator()
    const pdfGenerator = new PDFGenerator()

    // Get DTE data
    const dte = await dteGenerator.getDTE(Number.parseInt(params.id))
    if (!dte) {
      return NextResponse.json({ error: "DTE not found" }, { status: 404 })
    }

    // Get sale data
    const sale = db
      .prepare(`
      SELECT s.*, u.name as user_name, pm.name as payment_method_name
      FROM sales s
      JOIN users u ON s.user_id = u.id
      JOIN payment_methods pm ON s.payment_method_id = pm.id
      WHERE s.id = ?
    `)
      .get(dte.sale_id) as any

    // Get sale details
    const details = db
      .prepare(`
      SELECT sd.*, p.name as product_name
      FROM sale_details sd
      JOIN products p ON sd.product_id = p.id
      WHERE sd.sale_id = ?
    `)
      .all(dte.sale_id) as any[]

    // Generate HTML
    const html = pdfGenerator.generateInvoiceHTML({
      sale,
      dte,
      details,
      company: {},
    })

    return new NextResponse(html, {
      headers: {
        "Content-Type": "text/html",
        "Content-Disposition": `inline; filename="Factura_${dte.document_number}.html"`,
      },
    })
  } catch (error) {
    console.error("Generate PDF error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

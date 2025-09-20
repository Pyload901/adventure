import { type NextRequest, NextResponse } from "next/server"
import { DTEGenerator } from "@/lib/dte-generator"

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const userRole = request.headers.get("x-user-role")

    if (!["admin", "vendedor", "auditor"].includes(userRole || "")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const dteGenerator = new DTEGenerator()
    const dte = await dteGenerator.getDTE(Number.parseInt(params.id))

    if (!dte) {
      return NextResponse.json({ error: "DTE not found" }, { status: 404 })
    }

    return new NextResponse(dte.xml_content, {
      headers: {
        "Content-Type": "application/xml",
        "Content-Disposition": `attachment; filename="DTE_${dte.document_number}.xml"`,
      },
    })
  } catch (error) {
    console.error("Get DTE XML error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

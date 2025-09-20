import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/database"
import { DTEGenerator } from "@/lib/dte-generator"

export async function GET(request: NextRequest) {
  try {
    const userRole = request.headers.get("x-user-role")
    const userId = request.headers.get("x-user-id")

    if (!["admin", "vendedor", "auditor"].includes(userRole || "")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const page = Number.parseInt(searchParams.get("page") || "1")
    const limit = Number.parseInt(searchParams.get("limit") || "20")
    const offset = (page - 1) * limit

    const db = getDatabase()

    let query = `
      SELECT s.*, u.name as user_name, pm.name as payment_method_name
      FROM sales s
      JOIN users u ON s.user_id = u.id
      JOIN payment_methods pm ON s.payment_method_id = pm.id
    `
    const params: any[] = []

    // If not admin or auditor, only show own sales
    if (userRole === "vendedor") {
      query += " WHERE s.user_id = ?"
      params.push(Number.parseInt(userId!))
    }

    query += " ORDER BY s.created_at DESC LIMIT ? OFFSET ?"
    params.push(limit, offset)

    const sales = db.prepare(query).all(...params)

    return NextResponse.json(sales)
  } catch (error) {
    console.error("Get sales error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const userRole = request.headers.get("x-user-role")
    const userId = request.headers.get("x-user-id")

    if (!["admin", "vendedor"].includes(userRole || "")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const { items, customer, payment_method_id, payment_reference, discount_amount = 0 } = await request.json()

    if (!items || items.length === 0) {
      return NextResponse.json({ error: "No items in sale" }, { status: 400 })
    }

    if (!payment_method_id) {
      return NextResponse.json({ error: "Payment method is required" }, { status: 400 })
    }

    const db = getDatabase()

    // Start transaction
    const transaction = db.transaction(() => {
      // Validate stock availability and calculate totals
      let subtotal = 0
      const validatedItems = []

      for (const item of items) {
        const product = db.prepare("SELECT * FROM products WHERE id = ? AND active = 1").get(item.product_id) as any

        if (!product) {
          throw new Error(`Product ${item.product_id} not found`)
        }

        if (product.stock < item.quantity) {
          throw new Error(`Insufficient stock for ${product.name}. Available: ${product.stock}`)
        }

        const lineSubtotal = item.quantity * item.unit_price - (item.discount_amount || 0)
        subtotal += lineSubtotal

        validatedItems.push({
          ...item,
          product,
          subtotal: lineSubtotal,
        })
      }

      // Calculate tax (13% IVA)
      const taxRate = 0.13
      const taxAmount = subtotal * taxRate
      const total = subtotal + taxAmount - discount_amount

      // Generate sale number
      const lastSale = db.prepare("SELECT sale_number FROM sales ORDER BY id DESC LIMIT 1").get() as any
      let saleNumber = "ADW-000001"

      if (lastSale) {
        const lastNumber = Number.parseInt(lastSale.sale_number.split("-")[1])
        saleNumber = `ADW-${String(lastNumber + 1).padStart(6, "0")}`
      }

      // Create sale record
      const saleResult = db
        .prepare(`
        INSERT INTO sales (
          sale_number, user_id, customer_name, customer_nit, customer_address,
          subtotal, discount_amount, tax_amount, total, payment_method_id, payment_reference, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
        .run(
          saleNumber,
          Number.parseInt(userId!),
          customer?.name || null,
          customer?.nit || null,
          customer?.address || null,
          subtotal,
          discount_amount,
          taxAmount,
          total,
          payment_method_id,
          payment_reference || null,
          "completed",
        )

      const saleId = saleResult.lastInsertRowid

      // Create sale details and update stock
      for (const item of validatedItems) {
        // Insert sale detail
        db.prepare(`
          INSERT INTO sale_details (
            sale_id, product_id, quantity, unit_price, discount_percent, discount_amount, subtotal
          ) VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(
          saleId,
          item.product_id,
          item.quantity,
          item.unit_price,
          item.discount_percent || 0,
          item.discount_amount || 0,
          item.subtotal,
        )

        // Update product stock
        const newStock = item.product.stock - item.quantity
        db.prepare("UPDATE products SET stock = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(
          newStock,
          item.product_id,
        )

        // Record stock movement
        db.prepare(`
          INSERT INTO stock_movements (
            product_id, movement_type, quantity, previous_stock, new_stock, 
            reference_id, reference_type, user_id
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          item.product_id,
          "sale",
          -item.quantity,
          item.product.stock,
          newStock,
          saleId,
          "sale",
          Number.parseInt(userId!),
        )
      }

      // Log sale creation
      db.prepare(`
        INSERT INTO audit_logs (user_id, action, table_name, record_id, description)
        VALUES (?, ?, ?, ?, ?)
      `).run(
        Number.parseInt(userId!),
        "create_sale",
        "sales",
        saleId,
        `Created sale ${saleNumber} for $${total.toFixed(2)}`,
      )

      const dteGenerator = new DTEGenerator()

      // Prepare DTE data
      const dteData = {
        saleId: saleId as number,
        saleNumber,
        customerName: customer?.name,
        customerNit: customer?.nit,
        customerAddress: customer?.address,
        subtotal,
        taxAmount,
        total,
        items: validatedItems.map((item) => ({
          product_name: item.product.name,
          quantity: item.quantity,
          unit_price: item.unit_price,
          discount_amount: item.discount_amount || 0,
          subtotal: item.subtotal,
        })),
        userId: Number.parseInt(userId!),
      }

      // Generate DTE automatically
      try {
        const dteResult = dteGenerator.generateDTE(dteData)
        // DTE generation is async but we don't wait for it in the transaction
        // It will be generated in the background
      } catch (dteError) {
        console.error("DTE generation error:", dteError)
        // Don't fail the sale if DTE generation fails
      }

      return { saleId, saleNumber, total }
    })

    const result = transaction()

    return NextResponse.json({
      success: true,
      sale_id: result.saleId,
      sale_number: result.saleNumber,
      total: result.total,
    })
  } catch (error: any) {
    console.error("Create sale error:", error)
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 })
  }
}

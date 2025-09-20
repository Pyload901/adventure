import { type NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/database"

export async function GET(request: NextRequest) {
  try {
    const userRole = request.headers.get("x-user-role")

    if (userRole !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const db = getDatabase()
    const configs = db
      .prepare(`
      SELECT config_key, config_value, description
      FROM system_config
      ORDER BY config_key
    `)
      .all()

    return NextResponse.json(configs)
  } catch (error) {
    console.error("Get config error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const userRole = request.headers.get("x-user-role")
    const userId = request.headers.get("x-user-id")

    if (userRole !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const { configs } = await request.json()

    if (!configs || !Array.isArray(configs)) {
      return NextResponse.json({ error: "Invalid config data" }, { status: 400 })
    }

    const db = getDatabase()

    // Start transaction
    const transaction = db.transaction(() => {
      for (const config of configs) {
        const { config_key, config_value } = config

        // Get old value for audit
        const oldConfig = db
          .prepare("SELECT config_value FROM system_config WHERE config_key = ?")
          .get(config_key) as any

        // Update config
        db.prepare(`
          UPDATE system_config 
          SET config_value = ?, updated_at = CURRENT_TIMESTAMP 
          WHERE config_key = ?
        `).run(config_value, config_key)

        // Log configuration change
        db.prepare(`
          INSERT INTO audit_logs (user_id, action, table_name, description, old_values, new_values)
          VALUES (?, ?, ?, ?, ?, ?)
        `).run(
          Number.parseInt(userId!),
          "update_config",
          "system_config",
          `Updated configuration: ${config_key}`,
          JSON.stringify({ [config_key]: oldConfig?.config_value }),
          JSON.stringify({ [config_key]: config_value }),
        )
      }
    })

    transaction()

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Update config error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

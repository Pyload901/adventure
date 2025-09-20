import Database from "better-sqlite3"
import path from "path"
import fs from "fs"

// Database connection
let db: Database.Database | null = null

export function getDatabase(): Database.Database {
  if (!db) {
    const dbPath = path.join(process.cwd(), "data", "adventureworks.db")

    // Ensure data directory exists
    const dataDir = path.dirname(dbPath)
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true })
    }

    db = new Database(dbPath)

    // Enable foreign keys
    db.pragma("foreign_keys = ON")

    try {
      initializeDatabase()
    } catch (error) {
      console.error("Failed to initialize database:", error)
      // Don't throw here, let the app continue and handle errors gracefully
    }
  }

  return db
}

function initializeDatabase() {
  if (!db) return

  try {
    // Check if tables exist
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all()

    if (tables.length === 0) {
      console.log("Initializing database schema...")

      // Read and execute schema
      const schemaPath = path.join(process.cwd(), "scripts", "01-create-database-schema.sql")
      const seedPath = path.join(process.cwd(), "scripts", "02-seed-initial-data.sql")

      if (fs.existsSync(schemaPath)) {
        const schema = fs.readFileSync(schemaPath, "utf8")
        const statements = schema.split(";").filter((stmt) => stmt.trim())
        for (const statement of statements) {
          if (statement.trim()) {
            try {
              db.exec(statement)
            } catch (stmtError) {
              console.error("Error executing statement:", statement, stmtError)
            }
          }
        }
        console.log("Database schema created successfully")
      }

      if (fs.existsSync(seedPath)) {
        const seedData = fs.readFileSync(seedPath, "utf8")
        const statements = seedData.split(";").filter((stmt) => stmt.trim())
        for (const statement of statements) {
          if (statement.trim()) {
            try {
              db.exec(statement)
            } catch (stmtError) {
              console.error("Error executing seed statement:", statement, stmtError)
            }
          }
        }
        console.log("Initial data seeded successfully")
      }
    }
  } catch (error) {
    console.error("Error initializing database:", error)
    throw error
  }
}

// Database models and types
export interface User {
  id: number
  name: string
  email: string
  password_hash: string
  role_id: number
  active: boolean
  created_at: string
  updated_at: string
}

export interface Role {
  id: number
  name: string
  description: string
  created_at: string
}

export interface Product {
  id: number
  name: string
  sku: string
  description: string
  category_id: number
  price: number
  cost: number
  stock: number
  min_stock: number
  active: boolean
  created_at: string
  updated_at: string
}

export interface Category {
  id: number
  name: string
  description: string
  active: boolean
  created_at: string
}

export interface Sale {
  id: number
  sale_number: string
  user_id: number
  customer_name?: string
  customer_nit?: string
  customer_address?: string
  subtotal: number
  discount_amount: number
  tax_amount: number
  total: number
  payment_method_id: number
  payment_reference?: string
  status: string
  created_at: string
}

export interface SaleDetail {
  id: number
  sale_id: number
  product_id: number
  quantity: number
  unit_price: number
  discount_percent: number
  discount_amount: number
  subtotal: number
  created_at: string
}

export interface DTEDocument {
  id: number
  sale_id: number
  document_type: string
  document_number: string
  uuid?: string
  xml_content: string
  digital_signature?: string
  status: string
  issued_at: string
  approved_at?: string
  created_at: string
}

export interface StockMovement {
  id: number
  product_id: number
  movement_type: string
  quantity: number
  previous_stock: number
  new_stock: number
  reference_id?: number
  reference_type?: string
  notes?: string
  user_id: number
  created_at: string
}

export interface AuditLog {
  id: number
  user_id: number
  action: string
  table_name?: string
  record_id?: number
  old_values?: string
  new_values?: string
  description?: string
  ip_address?: string
  user_agent?: string
  created_at: string
}

export interface SystemConfig {
  id: number
  config_key: string
  config_value?: string
  description?: string
  created_at: string
  updated_at: string
}

// Close database connection
export function closeDatabase() {
  if (db) {
    db.close()
    db = null
  }
}

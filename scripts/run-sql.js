const Database = require("better-sqlite3")
const fs = require("fs")
const path = require("path")

const sqlFile = process.argv[2]
if (!sqlFile) {
  console.error("Please provide a SQL file path")
  process.exit(1)
}

const sqlPath = path.resolve(sqlFile)
if (!fs.existsSync(sqlPath)) {
  console.error(`SQL file not found: ${sqlPath}`)
  process.exit(1)
}

const sql = fs.readFileSync(sqlPath, "utf8")
const db = new Database("adventure-works.db")

try {
  // Split SQL by semicolons and execute each statement
  const statements = sql.split(";").filter((stmt) => stmt.trim())

  statements.forEach((statement) => {
    if (statement.trim()) {
      db.exec(statement)
    }
  })

  console.log(`Successfully executed: ${sqlFile}`)
} catch (error) {
  console.error(`Error executing SQL: ${error.message}`)
  process.exit(1)
} finally {
  db.close()
}

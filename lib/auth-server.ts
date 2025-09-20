import bcrypt from "bcryptjs"
import { getDatabase, type User } from "./database"
import type { AuthUser, LoginCredentials } from "./auth"

export async function authenticateUser(credentials: LoginCredentials): Promise<AuthUser | null> {
  const db = getDatabase()

  try {
    const user = db
      .prepare(`
      SELECT u.*, r.name as role_name 
      FROM users u 
      JOIN roles r ON u.role_id = r.id 
      WHERE u.email = ? AND u.active = 1
    `)
      .get(credentials.email) as (User & { role_name: string }) | undefined

    if (!user) {
      return null
    }

    const isValidPassword = await bcrypt.compare(credentials.password, user.password_hash)

    if (!isValidPassword) {
      return null
    }

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role_name,
      role_id: user.role_id,
    }
  } catch (error) {
    console.error("Authentication error:", error)
    return null
  }
}

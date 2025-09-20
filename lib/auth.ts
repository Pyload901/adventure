import bcrypt from "bcryptjs"
import { SignJWT, jwtVerify } from "jose"

const JWT_SECRET = process.env.JWT_SECRET || "adventure-works-secret-key"
const secret = new TextEncoder().encode(JWT_SECRET)
const JWT_EXPIRES_IN = "8h"

export interface AuthUser {
  id: number
  name: string
  email: string
  role: string
  role_id: number
}

export interface LoginCredentials {
  email: string
  password: string
}

export async function generateToken(user: AuthUser): Promise<string> {
  return await new SignJWT({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    role_id: user.role_id,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(JWT_EXPIRES_IN)
    .sign(secret)
}

export async function verifyToken(token: string): Promise<AuthUser | null> {
  try {
    const { payload } = await jwtVerify(token, secret)
    return {
      id: payload.id as number,
      name: (payload.name as string) || "",
      email: payload.email as string,
      role: payload.role as string,
      role_id: payload.role_id as number,
    }
  } catch (error) {
    return null
  }
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10)
}

export function hasPermission(userRole: string, requiredRoles: string[]): boolean {
  return requiredRoles.includes(userRole) || userRole === "admin"
}

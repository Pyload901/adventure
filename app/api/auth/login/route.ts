import { type NextRequest, NextResponse } from "next/server"
import { authenticateUser } from "@/lib/auth-server"
import { generateToken } from "@/lib/auth"
import { getDatabase } from "@/lib/database"

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 })
    }

    const user = await authenticateUser({ email, password })

    if (!user) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 })
    }

    const token = await generateToken(user)

    try {
      const db = getDatabase()
      db.prepare(`
        INSERT INTO audit_logs (user_id, action, description, ip_address, user_agent)
        VALUES (?, ?, ?, ?, ?)
      `).run(
        user.id,
        "login",
        "User logged in successfully",
        request.headers.get("x-forwarded-for") || "unknown",
        request.headers.get("user-agent") || "unknown",
      )
    } catch (auditError) {
      console.error("Audit log error:", auditError)
      // Continue with login even if audit fails
    }

    const response = NextResponse.json(
      {
        success: true,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      },
      {
        headers: {
          "Content-Type": "application/json",
        },
      },
    )

    // Set HTTP-only cookie
    response.cookies.set("auth-token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 8 * 60 * 60, // 8 hours
      path: "/", // Explicitly set path
    })

    return response
  } catch (error) {
    console.error("Login error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      {
        status: 500,
        headers: {
          "Content-Type": "application/json",
        },
      },
    )
  }
}

"use client"

import type React from "react"

import { useAuth } from "@/contexts/auth-context"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"

interface ProtectedRouteProps {
  children: React.ReactNode
  allowedRoles?: string[]
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [shouldRender, setShouldRender] = useState(false)

  useEffect(() => {
    if (!loading) {
      if (!user) {
        const timer = setTimeout(() => {
          router.push("/login")
        }, 500)
        return () => clearTimeout(timer)
      }

      if (allowedRoles && !allowedRoles.includes(user.role) && user.role !== "admin") {
        router.push("/unauthorized")
        return
      }

      setShouldRender(true)
    }
  }, [user, loading, allowedRoles, router])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-2 text-sm text-muted-foreground">Cargando...</p>
        </div>
      </div>
    )
  }

  if (!user || !shouldRender) {
    return null
  }

  if (allowedRoles && !allowedRoles.includes(user.role) && user.role !== "admin") {
    return null
  }

  return <>{children}</>
}

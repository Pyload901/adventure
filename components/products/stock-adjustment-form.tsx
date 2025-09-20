"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface Product {
  id: number
  name: string
  stock: number
}

interface StockAdjustmentFormProps {
  product: Product
  onClose: () => void
  onSuccess: () => void
}

export function StockAdjustmentForm({ product, onClose, onSuccess }: StockAdjustmentFormProps) {
  const [adjustment, setAdjustment] = useState("")
  const [notes, setNotes] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      const adjustmentValue = Number.parseInt(adjustment)
      if (isNaN(adjustmentValue) || adjustmentValue === 0) {
        setError("El ajuste debe ser un número diferente de cero")
        setLoading(false)
        return
      }

      const response = await fetch(`/api/products/${product.id}/stock`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          adjustment: adjustmentValue,
          notes: notes || null,
        }),
      })

      if (response.ok) {
        onSuccess()
      } else {
        const data = await response.json()
        setError(data.error || "Error al ajustar el stock")
      }
    } catch (error) {
      setError("Error al ajustar el stock")
    } finally {
      setLoading(false)
    }
  }

  const newStock = product.stock + (Number.parseInt(adjustment) || 0)

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="space-y-2">
        <Label>Producto</Label>
        <div className="p-3 bg-muted rounded-md">
          <div className="font-medium">{product.name}</div>
          <div className="text-sm text-muted-foreground">Stock actual: {product.stock}</div>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="adjustment">Ajuste de Stock *</Label>
        <Input
          id="adjustment"
          type="number"
          value={adjustment}
          onChange={(e) => setAdjustment(e.target.value)}
          placeholder="Ej: +10 para aumentar, -5 para reducir"
          required
        />
        <div className="text-sm text-muted-foreground">Nuevo stock: {isNaN(newStock) ? "-" : newStock}</div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notas</Label>
        <Textarea
          id="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Motivo del ajuste (opcional)"
          rows={3}
        />
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? "Ajustando..." : "Ajustar Stock"}
        </Button>
      </div>
    </form>
  )
}

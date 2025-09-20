"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

interface Customer {
  name?: string
  nit?: string
  address?: string
}

interface CustomerFormProps {
  customer: Customer
  onSave: (customer: Customer) => void
  onCancel: () => void
}

export function CustomerForm({ customer, onSave, onCancel }: CustomerFormProps) {
  const [formData, setFormData] = useState<Customer>({
    name: "",
    nit: "",
    address: "",
  })

  useEffect(() => {
    setFormData(customer)
  }, [customer])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave(formData)
  }

  const handleChange = (field: keyof Customer, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="customer-name">Nombre del Cliente</Label>
        <Input
          id="customer-name"
          value={formData.name || ""}
          onChange={(e) => handleChange("name", e.target.value)}
          placeholder="Nombre completo o razón social"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="customer-nit">NIT</Label>
        <Input
          id="customer-nit"
          value={formData.nit || ""}
          onChange={(e) => handleChange("nit", e.target.value)}
          placeholder="0000-000000-000-0"
        />
        <div className="text-xs text-muted-foreground">Requerido para Comprobante de Crédito Fiscal (CCF)</div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="customer-address">Dirección</Label>
        <Textarea
          id="customer-address"
          value={formData.address || ""}
          onChange={(e) => handleChange("address", e.target.value)}
          placeholder="Dirección completa"
          rows={3}
        />
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit">Guardar</Button>
      </div>
    </form>
  )
}

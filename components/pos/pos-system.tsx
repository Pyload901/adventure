"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { Plus, Minus, Trash2, ShoppingCart, CreditCard } from "lucide-react"
import { ProductSelector } from "./product-selector"
import { CustomerForm } from "./customer-form"

interface Product {
  id: number
  name: string
  sku: string
  price: number
  stock: number
  category_name: string
}

interface CartItem {
  product_id: number
  product_name: string
  quantity: number
  unit_price: number
  discount_percent: number
  discount_amount: number
  subtotal: number
}

interface PaymentMethod {
  id: number
  name: string
}

interface Customer {
  name?: string
  nit?: string
  address?: string
}

export function POSSystem() {
  const [cart, setCart] = useState<CartItem[]>([])
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([])
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>("")
  const [paymentReference, setPaymentReference] = useState("")
  const [customer, setCustomer] = useState<Customer>({})
  const [globalDiscount, setGlobalDiscount] = useState(0)
  const [showProductSelector, setShowProductSelector] = useState(false)
  const [showCustomerForm, setShowCustomerForm] = useState(false)
  const [showPaymentDialog, setShowPaymentDialog] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  useEffect(() => {
    fetchPaymentMethods()
  }, [])

  const fetchPaymentMethods = async () => {
    try {
      const response = await fetch("/api/payment-methods")
      if (response.ok) {
        const data = await response.json()
        setPaymentMethods(data)
      }
    } catch (error) {
      console.error("Error fetching payment methods:", error)
    }
  }

  const addToCart = (product: Product, quantity = 1) => {
    setCart((prev) => {
      const existingItem = prev.find((item) => item.product_id === product.id)

      if (existingItem) {
        const newQuantity = existingItem.quantity + quantity
        if (newQuantity > product.stock) {
          setError(`Stock insuficiente para ${product.name}. Disponible: ${product.stock}`)
          return prev
        }

        return prev.map((item) =>
          item.product_id === product.id
            ? {
                ...item,
                quantity: newQuantity,
                subtotal: newQuantity * item.unit_price - item.discount_amount,
              }
            : item,
        )
      }

      if (quantity > product.stock) {
        setError(`Stock insuficiente para ${product.name}. Disponible: ${product.stock}`)
        return prev
      }

      return [
        ...prev,
        {
          product_id: product.id,
          product_name: product.name,
          quantity,
          unit_price: product.price,
          discount_percent: 0,
          discount_amount: 0,
          subtotal: quantity * product.price,
        },
      ]
    })

    setShowProductSelector(false)
    setError("")
  }

  const updateQuantity = (productId: number, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeFromCart(productId)
      return
    }

    setCart((prev) =>
      prev.map((item) =>
        item.product_id === productId
          ? {
              ...item,
              quantity: newQuantity,
              subtotal: newQuantity * item.unit_price - item.discount_amount,
            }
          : item,
      ),
    )
  }

  const updateDiscount = (productId: number, discountPercent: number) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.product_id === productId) {
          const discountAmount = (item.quantity * item.unit_price * discountPercent) / 100
          return {
            ...item,
            discount_percent: discountPercent,
            discount_amount: discountAmount,
            subtotal: item.quantity * item.unit_price - discountAmount,
          }
        }
        return item
      }),
    )
  }

  const removeFromCart = (productId: number) => {
    setCart((prev) => prev.filter((item) => item.product_id !== productId))
  }

  const clearCart = () => {
    setCart([])
    setCustomer({})
    setGlobalDiscount(0)
    setSelectedPaymentMethod("")
    setPaymentReference("")
    setError("")
    setSuccess("")
  }

  const calculateTotals = () => {
    const subtotal = cart.reduce((sum, item) => sum + item.subtotal, 0)
    const taxAmount = subtotal * 0.13 // 13% IVA
    const total = subtotal + taxAmount - globalDiscount

    return { subtotal, taxAmount, total }
  }

  const handleCheckout = () => {
    if (cart.length === 0) {
      setError("El carrito está vacío")
      return
    }

    setShowPaymentDialog(true)
  }

  const processSale = async () => {
    if (!selectedPaymentMethod) {
      setError("Seleccione un método de pago")
      return
    }

    setLoading(true)
    setError("")

    try {
      const response = await fetch("/api/sales", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          items: cart,
          customer: Object.keys(customer).length > 0 ? customer : null,
          payment_method_id: Number.parseInt(selectedPaymentMethod),
          payment_reference: paymentReference || null,
          discount_amount: globalDiscount,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setSuccess(`Venta ${data.sale_number} procesada exitosamente. Total: $${data.total.toFixed(2)}`)
        clearCart()
        setShowPaymentDialog(false)
      } else {
        const data = await response.json()
        setError(data.error || "Error al procesar la venta")
      }
    } catch (error) {
      setError("Error al procesar la venta")
    } finally {
      setLoading(false)
    }
  }

  const { subtotal, taxAmount, total } = calculateTotals()

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("es-SV", {
      style: "currency",
      currency: "USD",
    }).format(amount)
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-screen p-6">
      {/* Product Selection and Cart */}
      <div className="lg:col-span-2 space-y-4">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold">Punto de Venta</h1>
          <div className="flex gap-2">
            <Button onClick={() => setShowProductSelector(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Agregar Producto
            </Button>
            <Button variant="outline" onClick={() => setShowCustomerForm(true)}>
              Cliente
            </Button>
          </div>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {success && (
          <Alert>
            <AlertDescription>{success}</AlertDescription>
          </Alert>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShoppingCart className="h-5 w-5" />
              Carrito de Compras ({cart.length} items)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {cart.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <ShoppingCart className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>El carrito está vacío</p>
                <p className="text-sm">Agregue productos para comenzar una venta</p>
              </div>
            ) : (
              <div className="space-y-4">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Producto</TableHead>
                      <TableHead>Cantidad</TableHead>
                      <TableHead>Precio</TableHead>
                      <TableHead>Descuento %</TableHead>
                      <TableHead>Subtotal</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {cart.map((item) => (
                      <TableRow key={item.product_id}>
                        <TableCell className="font-medium">{item.product_name}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => updateQuantity(item.product_id, item.quantity - 1)}
                            >
                              <Minus className="h-3 w-3" />
                            </Button>
                            <span className="w-8 text-center">{item.quantity}</span>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => updateQuantity(item.product_id, item.quantity + 1)}
                            >
                              <Plus className="h-3 w-3" />
                            </Button>
                          </div>
                        </TableCell>
                        <TableCell>{formatCurrency(item.unit_price)}</TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            min="0"
                            max="100"
                            value={item.discount_percent}
                            onChange={(e) => updateDiscount(item.product_id, Number.parseFloat(e.target.value) || 0)}
                            className="w-20"
                          />
                        </TableCell>
                        <TableCell>{formatCurrency(item.subtotal)}</TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm" onClick={() => removeFromCart(item.product_id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                <div className="flex justify-between items-center">
                  <Button variant="outline" onClick={clearCart}>
                    Limpiar Carrito
                  </Button>
                  <div className="flex items-center gap-2">
                    <Label htmlFor="global-discount">Descuento Global:</Label>
                    <Input
                      id="global-discount"
                      type="number"
                      min="0"
                      step="0.01"
                      value={globalDiscount}
                      onChange={(e) => setGlobalDiscount(Number.parseFloat(e.target.value) || 0)}
                      className="w-24"
                    />
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Order Summary */}
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Resumen de Venta</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {customer.name && (
              <div>
                <Label className="text-sm font-medium">Cliente:</Label>
                <div className="text-sm">
                  <div>{customer.name}</div>
                  {customer.nit && <div>NIT: {customer.nit}</div>}
                </div>
              </div>
            )}

            <Separator />

            <div className="space-y-2">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>IVA (13%):</span>
                <span>{formatCurrency(taxAmount)}</span>
              </div>
              {globalDiscount > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Descuento:</span>
                  <span>-{formatCurrency(globalDiscount)}</span>
                </div>
              )}
              <Separator />
              <div className="flex justify-between text-lg font-bold">
                <span>Total:</span>
                <span>{formatCurrency(total)}</span>
              </div>
            </div>

            <Button className="w-full" onClick={handleCheckout} disabled={cart.length === 0}>
              <CreditCard className="h-4 w-4 mr-2" />
              Procesar Venta
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Product Selector Dialog */}
      <Dialog open={showProductSelector} onOpenChange={setShowProductSelector}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Seleccionar Producto</DialogTitle>
          </DialogHeader>
          <ProductSelector onSelectProduct={addToCart} />
        </DialogContent>
      </Dialog>

      {/* Customer Form Dialog */}
      <Dialog open={showCustomerForm} onOpenChange={setShowCustomerForm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Información del Cliente</DialogTitle>
          </DialogHeader>
          <CustomerForm
            customer={customer}
            onSave={(customerData) => {
              setCustomer(customerData)
              setShowCustomerForm(false)
            }}
            onCancel={() => setShowCustomerForm(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Payment Dialog */}
      <Dialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Procesar Pago</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Total a Pagar:</Label>
              <div className="text-2xl font-bold">{formatCurrency(total)}</div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="payment-method">Método de Pago *</Label>
              <Select value={selectedPaymentMethod} onValueChange={setSelectedPaymentMethod}>
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar método de pago" />
                </SelectTrigger>
                <SelectContent>
                  {paymentMethods.map((method) => (
                    <SelectItem key={method.id} value={method.id.toString()}>
                      {method.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="payment-reference">Referencia de Pago</Label>
              <Input
                id="payment-reference"
                value={paymentReference}
                onChange={(e) => setPaymentReference(e.target.value)}
                placeholder="Número de transacción, cheque, etc."
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowPaymentDialog(false)}>
                Cancelar
              </Button>
              <Button onClick={processSale} disabled={loading}>
                {loading ? "Procesando..." : "Confirmar Venta"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

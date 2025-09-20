import { getDatabase } from "./database"

interface InvoiceData {
  sale: any
  dte: any
  details: any[]
  company: any
}

export class PDFGenerator {
  private db = getDatabase()

  private getCompanyConfig() {
    const configs = this.db
      .prepare(`
      SELECT config_key, config_value 
      FROM system_config 
      WHERE config_key IN ('company_name', 'company_nit', 'company_nrc', 'company_address', 'company_phone', 'company_email')
    `)
      .all() as Array<{ config_key: string; config_value: string }>

    const configMap = configs.reduce(
      (acc, config) => {
        acc[config.config_key] = config.config_value
        return acc
      },
      {} as Record<string, string>,
    )

    return {
      name: configMap.company_name || "Adventure Works El Salvador",
      nit: configMap.company_nit || "0614-123456-001-2",
      nrc: configMap.company_nrc || "123456-7",
      address: configMap.company_address || "San Salvador, El Salvador",
      phone: configMap.company_phone || "+503 2222-3333",
      email: configMap.company_email || "info@adventureworks.com",
    }
  }

  generateInvoiceHTML(data: InvoiceData): string {
    const company = this.getCompanyConfig()
    const formatCurrency = (amount: number) =>
      new Intl.NumberFormat("es-SV", { style: "currency", currency: "USD" }).format(amount)

    const formatDate = (dateString: string) => {
      return new Date(dateString).toLocaleDateString("es-SV", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    }

    return `
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Factura ${data.dte.document_number}</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            margin: 0;
            padding: 20px;
            color: #333;
        }
        .invoice-header {
            display: flex;
            justify-content: space-between;
            align-items: start;
            margin-bottom: 30px;
            border-bottom: 2px solid #0066cc;
            padding-bottom: 20px;
        }
        .company-info {
            flex: 1;
        }
        .company-name {
            font-size: 24px;
            font-weight: bold;
            color: #0066cc;
            margin-bottom: 10px;
        }
        .company-details {
            font-size: 12px;
            line-height: 1.4;
        }
        .invoice-info {
            text-align: right;
            flex: 1;
        }
        .invoice-number {
            font-size: 20px;
            font-weight: bold;
            color: #0066cc;
            margin-bottom: 10px;
        }
        .invoice-details {
            font-size: 12px;
            line-height: 1.4;
        }
        .customer-info {
            background-color: #f8f9fa;
            padding: 15px;
            border-radius: 5px;
            margin-bottom: 20px;
        }
        .customer-title {
            font-weight: bold;
            margin-bottom: 10px;
            color: #0066cc;
        }
        .items-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 20px;
        }
        .items-table th,
        .items-table td {
            border: 1px solid #ddd;
            padding: 8px;
            text-align: left;
        }
        .items-table th {
            background-color: #0066cc;
            color: white;
            font-weight: bold;
        }
        .items-table .number-cell {
            text-align: right;
        }
        .totals-section {
            float: right;
            width: 300px;
            margin-top: 20px;
        }
        .totals-table {
            width: 100%;
            border-collapse: collapse;
        }
        .totals-table td {
            padding: 5px 10px;
            border-bottom: 1px solid #ddd;
        }
        .totals-table .label {
            text-align: right;
            font-weight: bold;
        }
        .totals-table .amount {
            text-align: right;
            width: 100px;
        }
        .total-row {
            background-color: #0066cc;
            color: white;
            font-weight: bold;
            font-size: 16px;
        }
        .footer {
            clear: both;
            margin-top: 40px;
            padding-top: 20px;
            border-top: 1px solid #ddd;
            font-size: 11px;
            text-align: center;
            color: #666;
        }
        .dte-info {
            background-color: #e8f4f8;
            padding: 10px;
            border-radius: 5px;
            margin-bottom: 20px;
            font-size: 12px;
        }
        .status-approved {
            color: #28a745;
            font-weight: bold;
        }
        .status-rejected {
            color: #dc3545;
            font-weight: bold;
        }
    </style>
</head>
<body>
    <div class="invoice-header">
        <div class="company-info">
            <div class="company-name">${company.name}</div>
            <div class="company-details">
                NIT: ${company.nit}<br>
                NRC: ${company.nrc}<br>
                ${company.address}<br>
                Tel: ${company.phone}<br>
                Email: ${company.email}
            </div>
        </div>
        <div class="invoice-info">
            <div class="invoice-number">${data.dte.document_type === "CCF" ? "CRÉDITO FISCAL" : "FACTURA"}</div>
            <div class="invoice-details">
                No. ${data.dte.document_number}<br>
                Fecha: ${formatDate(data.sale.created_at)}<br>
                UUID: ${data.dte.uuid}<br>
                Venta: ${data.sale.sale_number}
            </div>
        </div>
    </div>

    <div class="dte-info">
        <strong>Documento Tributario Electrónico (DTE)</strong><br>
        Estado: <span class="${data.dte.status === "approved" ? "status-approved" : "status-rejected"}">
            ${data.dte.status === "approved" ? "APROBADO" : "RECHAZADO"}
        </span><br>
        ${data.dte.approved_at ? `Aprobado: ${formatDate(data.dte.approved_at)}` : ""}
    </div>

    ${
      data.sale.customer_name
        ? `
    <div class="customer-info">
        <div class="customer-title">INFORMACIÓN DEL CLIENTE</div>
        <strong>${data.sale.customer_name}</strong><br>
        ${data.sale.customer_nit ? `NIT: ${data.sale.customer_nit}<br>` : ""}
        ${data.sale.customer_address ? `${data.sale.customer_address}` : ""}
    </div>
    `
        : `
    <div class="customer-info">
        <div class="customer-title">CLIENTE</div>
        <strong>Consumidor Final</strong>
    </div>
    `
    }

    <table class="items-table">
        <thead>
            <tr>
                <th>Descripción</th>
                <th>Cant.</th>
                <th>Precio Unit.</th>
                <th>Descuento</th>
                <th>Subtotal</th>
            </tr>
        </thead>
        <tbody>
            ${data.details
              .map(
                (item) => `
            <tr>
                <td>${item.product_name}</td>
                <td class="number-cell">${item.quantity}</td>
                <td class="number-cell">${formatCurrency(item.unit_price)}</td>
                <td class="number-cell">${formatCurrency(item.discount_amount)}</td>
                <td class="number-cell">${formatCurrency(item.subtotal)}</td>
            </tr>
            `,
              )
              .join("")}
        </tbody>
    </table>

    <div class="totals-section">
        <table class="totals-table">
            <tr>
                <td class="label">Subtotal:</td>
                <td class="amount">${formatCurrency(data.sale.subtotal)}</td>
            </tr>
            <tr>
                <td class="label">IVA (13%):</td>
                <td class="amount">${formatCurrency(data.sale.tax_amount)}</td>
            </tr>
            ${
              data.sale.discount_amount > 0
                ? `
            <tr>
                <td class="label">Descuento:</td>
                <td class="amount">-${formatCurrency(data.sale.discount_amount)}</td>
            </tr>
            `
                : ""
            }
            <tr class="total-row">
                <td class="label">TOTAL:</td>
                <td class="amount">${formatCurrency(data.sale.total)}</td>
            </tr>
        </table>
    </div>

    <div class="footer">
        <p>Este documento es una representación impresa de un Documento Tributario Electrónico (DTE)</p>
        <p>Generado por Adventure Works POS System - ${formatDate(new Date().toISOString())}</p>
    </div>
</body>
</html>
    `
  }
}

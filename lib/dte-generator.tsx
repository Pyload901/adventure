import { getDatabase } from "./database"
import crypto from "crypto"
import { v4 as uuidv4 } from "uuid"

interface DTEData {
  saleId: number
  saleNumber: string
  customerName?: string
  customerNit?: string
  customerAddress?: string
  subtotal: number
  taxAmount: number
  total: number
  items: Array<{
    product_name: string
    quantity: number
    unit_price: number
    discount_amount: number
    subtotal: number
  }>
  userId: number
}

interface CompanyConfig {
  name: string
  nit: string
  nrc: string
  address: string
  phone: string
  email: string
}

export class DTEGenerator {
  private db = getDatabase()

  private getCompanyConfig(): CompanyConfig {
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

  private generateDocumentNumber(): string {
    const lastDoc = this.db.prepare("SELECT document_number FROM dte_documents ORDER BY id DESC LIMIT 1").get() as any

    let nextNumber = 1
    if (lastDoc) {
      const lastNumber = Number.parseInt(lastDoc.document_number.split("-")[1])
      nextNumber = lastNumber + 1
    }

    return `ADW-${String(nextNumber).padStart(8, "0")}`
  }

  private generateXML(data: DTEData, documentNumber: string, uuid: string): string {
    const company = this.getCompanyConfig()
    const issuedAt = new Date().toISOString()
    const documentType = data.customerNit ? "CCF" : "FCF" // CCF for companies, FCF for consumers

    // Generate XML following El Salvador DTE structure (simplified for prototype)
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<dte:Envelope xmlns:dte="http://www.mh.gob.sv/dte" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <dte:Document>
    <dte:Identification>
      <dte:Version>1.0</dte:Version>
      <dte:DocumentType>${documentType}</dte:DocumentType>
      <dte:DocumentNumber>${documentNumber}</dte:DocumentNumber>
      <dte:UUID>${uuid}</dte:UUID>
      <dte:IssueDate>${issuedAt.split("T")[0]}</dte:IssueDate>
      <dte:IssueTime>${issuedAt.split("T")[1].split(".")[0]}</dte:IssueTime>
    </dte:Identification>
    
    <dte:Issuer>
      <dte:Name>${company.name}</dte:Name>
      <dte:TaxID>${company.nit}</dte:TaxID>
      <dte:RegistrationNumber>${company.nrc}</dte:RegistrationNumber>
      <dte:Address>${company.address}</dte:Address>
      <dte:Phone>${company.phone}</dte:Phone>
      <dte:Email>${company.email}</dte:Email>
    </dte:Issuer>
    
    <dte:Recipient>
      ${
        data.customerNit
          ? `
      <dte:Name>${data.customerName}</dte:Name>
      <dte:TaxID>${data.customerNit}</dte:TaxID>
      <dte:Address>${data.customerAddress || ""}</dte:Address>
      `
          : `
      <dte:Name>Consumidor Final</dte:Name>
      `
      }
    </dte:Recipient>
    
    <dte:Items>
      ${data.items
        .map(
          (item, index) => `
      <dte:Item>
        <dte:LineNumber>${index + 1}</dte:LineNumber>
        <dte:Description>${item.product_name}</dte:Description>
        <dte:Quantity>${item.quantity}</dte:Quantity>
        <dte:UnitPrice>${item.unit_price.toFixed(2)}</dte:UnitPrice>
        <dte:DiscountAmount>${item.discount_amount.toFixed(2)}</dte:DiscountAmount>
        <dte:LineTotal>${item.subtotal.toFixed(2)}</dte:LineTotal>
      </dte:Item>
      `,
        )
        .join("")}
    </dte:Items>
    
    <dte:Totals>
      <dte:Subtotal>${data.subtotal.toFixed(2)}</dte:Subtotal>
      <dte:TaxAmount>${data.taxAmount.toFixed(2)}</dte:TaxAmount>
      <dte:Total>${data.total.toFixed(2)}</dte:Total>
    </dte:Totals>
    
    <dte:Signature>
      <dte:SignedInfo>
        <dte:CanonicalizationMethod Algorithm="http://www.w3.org/TR/2001/REC-xml-c14n-20010315"/>
        <dte:SignatureMethod Algorithm="http://www.w3.org/2000/09/xmldsig#rsa-sha1"/>
        <dte:Reference URI="">
          <dte:DigestMethod Algorithm="http://www.w3.org/2000/09/xmldsig#sha1"/>
          <dte:DigestValue>SIMULATED_DIGEST_VALUE</dte:DigestValue>
        </dte:Reference>
      </dte:SignedInfo>
      <dte:SignatureValue>SIMULATED_SIGNATURE_VALUE</dte:SignatureValue>
    </dte:Signature>
  </dte:Document>
</dte:Envelope>`

    return xml
  }

  private generateDigitalSignature(xmlContent: string): string {
    // Simulated digital signature for prototype
    // In production, this would use a real certificate from El Salvador's authorities
    const hash = crypto.createHash("sha256").update(xmlContent).digest("hex")
    return `SIM_${hash.substring(0, 32).toUpperCase()}`
  }

  private simulateValidation(xmlContent: string): { approved: boolean; message: string } {
    // Simulate validation with El Salvador's tax authority
    // In production, this would make actual API calls to MH (Ministerio de Hacienda)

    // Basic validation checks
    if (!xmlContent.includes("<dte:DocumentNumber>")) {
      return { approved: false, message: "Missing document number" }
    }

    if (!xmlContent.includes("<dte:Issuer>")) {
      return { approved: false, message: "Missing issuer information" }
    }

    if (!xmlContent.includes("<dte:Items>")) {
      return { approved: false, message: "Missing items" }
    }

    // Simulate random approval (95% success rate for demo)
    const isApproved = Math.random() > 0.05

    return {
      approved: isApproved,
      message: isApproved ? "Document approved by tax authority" : "Document rejected by tax authority",
    }
  }

  async generateDTE(data: DTEData): Promise<{
    success: boolean
    dteId?: number
    documentNumber?: string
    uuid?: string
    error?: string
  }> {
    try {
      const documentNumber = this.generateDocumentNumber()
      const uuid = uuidv4()
      const documentType = data.customerNit ? "CCF" : "FCF"

      // Generate XML content
      const xmlContent = this.generateXML(data, documentNumber, uuid)

      // Generate digital signature
      const digitalSignature = this.generateDigitalSignature(xmlContent)

      // Simulate validation with tax authority
      const validation = this.simulateValidation(xmlContent)

      // Save DTE to database
      const result = this.db
        .prepare(`
        INSERT INTO dte_documents (
          sale_id, document_type, document_number, uuid, xml_content, 
          digital_signature, status, issued_at, approved_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
        .run(
          data.saleId,
          documentType,
          documentNumber,
          uuid,
          xmlContent,
          digitalSignature,
          validation.approved ? "approved" : "rejected",
          new Date().toISOString(),
          validation.approved ? new Date().toISOString() : null,
        )

      // Log DTE generation
      this.db
        .prepare(`
        INSERT INTO audit_logs (user_id, action, table_name, record_id, description)
        VALUES (?, ?, ?, ?, ?)
      `)
        .run(
          data.userId,
          "generate_dte",
          "dte_documents",
          result.lastInsertRowid,
          `Generated DTE ${documentNumber} - Status: ${validation.approved ? "Approved" : "Rejected"}`,
        )

      if (!validation.approved) {
        return {
          success: false,
          error: validation.message,
        }
      }

      return {
        success: true,
        dteId: result.lastInsertRowid as number,
        documentNumber,
        uuid,
      }
    } catch (error) {
      console.error("DTE generation error:", error)
      return {
        success: false,
        error: "Failed to generate DTE",
      }
    }
  }

  async getDTE(dteId: number): Promise<any> {
    return this.db
      .prepare(`
      SELECT d.*, s.sale_number, s.customer_name, s.customer_nit, s.total
      FROM dte_documents d
      JOIN sales s ON d.sale_id = s.id
      WHERE d.id = ?
    `)
      .get(dteId)
  }

  async getDTEBySale(saleId: number): Promise<any> {
    return this.db
      .prepare(`
      SELECT * FROM dte_documents 
      WHERE sale_id = ?
    `)
      .get(saleId)
  }
}

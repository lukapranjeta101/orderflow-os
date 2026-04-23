import Papa from 'papaparse'

// Column definitions — update header names here to match your pc/MRP import template.
// The order of this array controls the column order in the CSV.
const HEADER_COLUMNS = [
  { key: 'poNumber',       header: 'PO Number' },
  { key: 'supplierNumber', header: 'Supplier Number' },
  { key: 'dateOrdered',    header: 'Date Ordered' },
  { key: 'paymentTerms',   header: 'Payment Terms' },
  { key: 'shipVia',        header: 'Ship Via' },
  { key: 'freightTerms',   header: 'Freight Terms' },
  { key: 'fob',            header: 'FOB' },
  { key: 'taxStatus',      header: 'Tax Status' },
  { key: 'buyer',          header: 'Buyer' },
]

const ITEM_COLUMNS = [
  { key: 'lineNumber',     header: 'Line Number' },
  { key: 'partNumber',     header: 'Part Number' },
  { key: 'dockDate',       header: 'Dock Date' },
  { key: 'quantity',       header: 'Quantity' },
  { key: 'uom',            header: 'UOM' },
  { key: 'price',          header: 'Price' },
  { key: 'total',          header: 'Line Total' },
  { key: 'rawDescription', header: 'Raw Description' },
]

const ALL_COLUMNS = [...HEADER_COLUMNS, ...ITEM_COLUMNS]

/**
 * Generates a CSV string with one row per line item.
 * Header fields (PO number, buyer, etc.) are repeated on every row.
 *
 * @param {{ header: object, items: object[] }} parsed
 */
export function generateCsv({ header, items }) {
  const columnHeaders = ALL_COLUMNS.map(c => c.header)

  // If there are no line items, emit one row with just the header fields
  const rows = items.length > 0 ? items : [{}]

  const dataRows = rows.map(item => {
    return ALL_COLUMNS.map(col => {
      if (HEADER_COLUMNS.some(c => c.key === col.key)) {
        return header[col.key] ?? ''
      }
      return item[col.key] ?? ''
    })
  })

  return Papa.unparse([columnHeaders, ...dataRows])
}

export function downloadCsv(csvString, filename = 'purchase_order.csv') {
  const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href     = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

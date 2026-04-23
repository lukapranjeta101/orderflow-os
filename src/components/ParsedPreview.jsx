import { useState } from 'react'
import { generateCsv, downloadCsv } from '../utils/mapToCsv'

const HEADER_FIELDS = [
  { key: 'poNumber',       label: 'PO Number' },
  { key: 'supplierNumber', label: 'Supplier Number' },
  { key: 'dateOrdered',    label: 'Date Ordered' },
  { key: 'paymentTerms',   label: 'Payment Terms' },
  { key: 'shipVia',        label: 'Ship Via' },
  { key: 'freightTerms',   label: 'Freight Terms' },
  { key: 'fob',            label: 'FOB' },
  { key: 'taxStatus',      label: 'Tax Status' },
  { key: 'buyer',          label: 'Buyer' },
]

const ITEM_COLUMNS = [
  { key: 'lineNumber',     label: 'Line #',      width: '60px',  readOnly: true },
  { key: 'partNumber',     label: 'Part Number', width: '130px' },
  { key: 'rawDescription', label: 'Description', width: '220px' },
  { key: 'quantity',       label: 'Qty',         width: '70px'  },
  { key: 'uom',            label: 'UOM',         width: '70px'  },
  { key: 'price',          label: 'Price',       width: '90px'  },
  { key: 'total',          label: 'Total',       width: '90px'  },
  { key: 'dockDate',       label: 'Dock Date',   width: '110px' },
]

export function ParsedPreview({ parsed, rawText, onReset }) {
  const [header, setHeader] = useState(parsed.header)
  const [items,  setItems]  = useState(
    parsed.items.length > 0
      ? parsed.items
      : [emptyItem()]
  )
  const [showRaw, setShowRaw] = useState(false)

  function emptyItem() {
    return { lineNumber: '', partNumber: '', rawDescription: '', quantity: '', uom: '', price: '', total: '', dockDate: '' }
  }

  function handleHeaderChange(key, value) {
    setHeader(prev => ({ ...prev, [key]: value }))
  }

  function handleItemChange(index, key, value) {
    setItems(prev => prev.map((item, i) => i === index ? { ...item, [key]: value } : item))
  }

  function addRow() {
    setItems(prev => [...prev, emptyItem()])
  }

  function removeRow(index) {
    setItems(prev => prev.filter((_, i) => i !== index))
  }

  function handleDownload() {
    const csv = generateCsv({ header, items })
    downloadCsv(csv)
  }

  const missingHeaderCount = HEADER_FIELDS.filter(f => !header[f.key]).length
  const itemsFound = parsed.items.length

  return (
    <div className="preview">

      {/* Top bar */}
      <div className="preview__header">
        <div>
          <h2>Review Extracted Data</h2>
          {missingHeaderCount > 0 && (
            <p className="preview__warning">
              {missingHeaderCount} header field{missingHeaderCount > 1 ? 's' : ''} not found — fill in manually
            </p>
          )}
          {itemsFound === 0 && (
            <p className="preview__warning">
              No line items extracted — check raw text and tune the parser, or add rows manually
            </p>
          )}
        </div>
        <button className="btn btn--secondary" onClick={onReset}>← Upload another</button>
      </div>

      {/* Header fields */}
      <section className="section">
        <h3 className="section__title">Order Header</h3>
        <div className="fields">
          {HEADER_FIELDS.map(({ key, label }) => (
            <div key={key} className={`field${!header[key] ? ' field--empty' : ''}`}>
              <label className="field__label">{label}</label>
              <input
                className="field__input"
                type="text"
                value={header[key] || ''}
                onChange={e => handleHeaderChange(key, e.target.value)}
                placeholder="Not found"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Line items table */}
      <section className="section">
        <h3 className="section__title">
          Line Items
          <span className="section__count">{items.length} row{items.length !== 1 ? 's' : ''}</span>
        </h3>
        <div className="table-wrap">
          <table className="items-table">
            <thead>
              <tr>
                {ITEM_COLUMNS.map(col => (
                  <th key={col.key} style={{ minWidth: col.width }}>{col.label}</th>
                ))}
                <th style={{ width: '36px' }} />
              </tr>
            </thead>
            <tbody>
              {items.map((item, idx) => (
                <tr key={idx} className={!item.partNumber ? 'row--empty' : ''}>
                  {ITEM_COLUMNS.map(col => (
                    <td key={col.key}>
                      {col.readOnly
                        ? <span className="cell-readonly">{item[col.key] || idx + 1}</span>
                        : <input
                            className="cell-input"
                            type="text"
                            value={item[col.key] || ''}
                            onChange={e => handleItemChange(idx, col.key, e.target.value)}
                            placeholder="—"
                          />
                      }
                    </td>
                  ))}
                  <td>
                    <button
                      className="btn-remove"
                      onClick={() => removeRow(idx)}
                      title="Remove row"
                    >×</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button className="btn btn--ghost btn--add-row" onClick={addRow}>+ Add row</button>
      </section>

      {/* Actions */}
      <div className="preview__actions">
        <button className="btn btn--primary" onClick={handleDownload}>
          Download CSV
        </button>
        <button className="btn btn--ghost" onClick={() => setShowRaw(v => !v)}>
          {showRaw ? 'Hide' : 'Show'} raw text
        </button>
      </div>

      {showRaw && <pre className="raw-text">{rawText}</pre>}
    </div>
  )
}

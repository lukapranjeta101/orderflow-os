/**
 * Rule-based field extraction from raw PO text.
 *
 * DEBUGGING: use the "Show raw text" panel to see exactly what pdfjs extracted.
 * All tuning points are marked with TUNE THIS.
 */

// ─── Helpers ──────────────────────────────────────────────────────────────────

function firstMatch(text, patterns) {
  for (const pattern of patterns) {
    const m = text.match(pattern)
    if (m && m[1] && m[1].trim()) return m[1].trim()
  }
  return ''
}

// ─── Header fields ────────────────────────────────────────────────────────────

function extractHeader(rawText) {
  const t = rawText
  return {
    poNumber: firstMatch(t, [
      // "Purchase Order 451020462"  (no label word between "Order" and the number)
      /Purchase\s+Order\s+(\d[\w\-]+)/i,
      // "PO Number / PO No / PO #: ..."
      /P\.?O\.?\s*(?:Number|No\.?|#)\s*[:\-]?\s*([A-Z0-9][\w\-]+)/i,
      /Purchase\s*Order\s*(?:Number|No\.?|#)\s*[:\-]?\s*([A-Z0-9][\w\-]+)/i,
      /Order\s*(?:Number|No\.?|#)\s*[:\-]?\s*([A-Z0-9][\w\-]+)/i,
    ]),

    supplierNumber: firstMatch(t, [
      /(?:Supplier|Vendor)\s*(?:Number|No\.?|#|ID)\s*[:\-]?\s*([A-Z0-9][\w\-]+)/i,
      /(?:Supplier|Vendor)\s*[:\-]\s*([A-Z0-9][\w\-]+)/i,
    ]),

    dateOrdered: firstMatch(t, [
      /(?:Order\s*Date|PO\s*Date|Date\s*Ordered|Date\s*of\s*Order)\s*[:\-]?\s*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i,
      /(?:^|\s)Date\s*[:\-]?\s*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/im,
    ]),

    paymentTerms: firstMatch(t, [
      /Payment\s*Terms?\s*[:\-]?\s*([^\n]{2,60})/i,
      /Terms?\s*of\s*Payment\s*[:\-]?\s*([^\n]{2,60})/i,
    ]),

    shipVia: firstMatch(t, [
      /Ship\s*Via\s*[:\-]?\s*([^\n]{2,60})/i,
      /Shipping\s*Method\s*[:\-]?\s*([^\n]{2,60})/i,
      /Carrier\s*[:\-]?\s*([^\n]{2,60})/i,
    ]),

    freightTerms: firstMatch(t, [
      /Freight\s*Terms?\s*[:\-]?\s*([^\n]{2,60})/i,
    ]),

    fob: firstMatch(t, [
      /F\.?O\.?B\.?\s*[:\-]?\s*([^\n]{2,60})/i,
    ]),

    taxStatus: firstMatch(t, [
      /Tax\s*(?:Status|Exempt(?:ion)?|Code)\s*[:\-]?\s*([^\n]{2,40})/i,
      /Tax\s*[:\-]\s*([^\n]{2,40})/i,
    ]),

    buyer: firstMatch(t, [
      /Buyer\s*[:\-]?\s*([^\n]{2,60})/i,
      /Purchased\s*[Bb]y\s*[:\-]?\s*([^\n]{2,60})/i,
      /Requested\s*[Bb]y\s*[:\-]?\s*([^\n]{2,60})/i,
      /Prepared\s*[Bb]y\s*[:\-]?\s*([^\n]{2,60})/i,
    ]),
  }
}

// ─── Line items ───────────────────────────────────────────────────────────────

function extractLineItems(rawText) {
  const lines = rawText.split('\n').map(l => l.trim()).filter(Boolean)
  const items = []

  // Step 1: find the column header row.
  //
  // TUNE THIS: update keywords to match your PO's actual table header text.
  // This PO uses:  # | Avtr # | Manu # | Draw # | Version | Dock Date | Quantity | U/M | Price | Total $
  // We detect by looking for "Dock Date" + "Quantity" (or fallback signals).
  let headerIdx = -1
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i].toLowerCase()
    // Primary: this specific PO format
    if (l.includes('dock date') && (l.includes('quantity') || l.includes('u/m'))) {
      headerIdx = i
      break
    }
    // Fallback: generic PO table headers
    const hasItem  = l.includes('part') || l.includes('item') || l.includes('material') || l.includes('avtr')
    const hasQty   = l.includes('qty') || l.includes('quantity')
    const hasPrice = l.includes('price') || l.includes('amount') || l.includes('cost')
    if (hasItem && hasQty && hasPrice) {
      headerIdx = i
      break
    }
  }

  if (headerIdx === -1) return items

  // Step 2: parse each data row after the header.
  for (let i = headerIdx + 1; i < lines.length; i++) {
    const line = lines[i]

    // Stop at footer markers.
    // TUNE THIS: add any text that reliably signals the end of line items.
    if (/^(sub\s*-?\s*total|total\s+(amount|price|cost|due|order)|notes?[\s:]|terms?[\s:]|authorized|confirmed|approved|page\s+\d)/i.test(line)) break

    // LINE ITEM REGEX — right-anchored
    //
    // Strategy: lock onto the right side of the row first, then let rawDescription
    // absorb everything in between.
    //
    // Right-side anchors (in order, end of line):
    //   total    — digits with 2 decimal places, optional comma thousands  e.g. 3,130.78
    //   price    — same
    //   uom      — 1–6 letters, any case                                   e.g. EA, Each
    //   quantity — integer or decimal                                        e.g. 1  or  1.00
    //   dockDate — date with a 4-DIGIT year (M/D/YYYY or M-D-YYYY)
    //              ↑ This is what separates dock date from embedded 2-digit-year
    //              dates that may appear inside rawDescription (e.g. "12/9/25").
    //
    // Left-side anchors:
    //   lineNumber  — 1–3 leading digits
    //   partNumber  — first whitespace-delimited token after lineNumber
    //
    // rawDescription absorbs everything between partNumber and dockDate (lazy match).
    //
    // TUNE THIS if your PO uses a different column order or date format.
    // Groups: [1] lineNum  [2] partNum  [3] rawDescription  [4] dockDate  [5] qty  [6] uom  [7] price  [8] total
    // Dock date requires a 4-digit year — this separates it from embedded 2-digit-year dates in descriptions.
    const m = line.match(
      /^(\d{1,3})\s+([A-Z0-9][\w\-]+)\s+(.+?)\s+(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4})\s+(\d+(?:\.\d+)?)\s+([A-Za-z]{1,6})\s+([\d,]+\.\d{2})\s+([\d,]+\.\d{2})\s*$/i
    )

    if (m) {
      items.push({
        lineNumber:     m[1],
        partNumber:     m[2],
        rawDescription: m[3].trim(),
        dockDate:       m[4],
        quantity:       m[5],
        uom:            m[6],
        price:          m[7],
        total:          m[8],
      })
    }
  }

  return items
}

// ─── Public API ───────────────────────────────────────────────────────────────

export function parsePurchaseOrder(rawText) {
  return {
    header: extractHeader(rawText),
    items:  extractLineItems(rawText),
  }
}

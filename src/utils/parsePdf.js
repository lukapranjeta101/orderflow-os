import * as pdfjs from 'pdfjs-dist'

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).href

export async function extractTextFromPdf(file) {
  const arrayBuffer = await file.arrayBuffer()
  const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise

  const pages = []
  for (let i = 1; i <= pdf.numPages; i++) {
    const page    = await pdf.getPage(i)
    const content = await page.getTextContent()

    // Group text items into lines by y-position so the output reads top-to-bottom
    let lastY = null
    const pageLines = []
    let line = []

    for (const item of content.items) {
      if (!item.str) continue
      const y = item.transform[5]
      if (lastY !== null && Math.abs(y - lastY) > 2) {
        if (line.length) pageLines.push(line.join(' '))
        line = []
      }
      line.push(item.str)
      lastY = y
    }
    if (line.length) pageLines.push(line.join(' '))
    pages.push(pageLines.join('\n'))
  }

  return pages.join('\n\n--- Page Break ---\n\n')
}

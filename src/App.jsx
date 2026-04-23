import { useState } from 'react'
import { FileUpload } from './components/FileUpload'
import { ParsedPreview } from './components/ParsedPreview'
import { extractTextFromPdf } from './utils/parsePdf'
import { parsePurchaseOrder } from './utils/extractFields'
import './App.css'

function App() {
  const [status, setStatus] = useState('idle')   // idle | loading | done | error
  const [rawText, setRawText] = useState('')
  const [parsed, setParsed]   = useState(null)
  const [error, setError]     = useState(null)

  async function handleFile(file) {
    setStatus('loading')
    setError(null)
    try {
      const text = await extractTextFromPdf(file)
      setParsed(parsePurchaseOrder(text))
      setRawText(text)
      setStatus('done')
    } catch (err) {
      setError(err.message || 'Failed to parse PDF.')
      setStatus('error')
    }
  }

  function handleReset() {
    setStatus('idle')
    setRawText('')
    setParsed(null)
    setError(null)
  }

  return (
    <div className="app">
      <header className="app__header">
        <h1>PO Parser</h1>
        <p>Upload a purchase order PDF to extract fields and export a CSV</p>
      </header>

      <main className="app__main">
        {status === 'idle' && (
          <FileUpload onFile={handleFile} />
        )}

        {status === 'loading' && (
          <div className="status-message">
            <div className="spinner" />
            <p>Reading PDF…</p>
          </div>
        )}

        {status === 'error' && (
          <div className="status-message status-message--error">
            <p>{error}</p>
            <button className="btn btn--secondary" onClick={handleReset}>Try again</button>
          </div>
        )}

        {status === 'done' && parsed && (
          <ParsedPreview
            parsed={parsed}
            rawText={rawText}
            onReset={handleReset}
          />
        )}
      </main>
    </div>
  )
}

export default App

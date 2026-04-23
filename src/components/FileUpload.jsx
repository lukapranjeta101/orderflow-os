import { useDropzone } from 'react-dropzone'

export function FileUpload({ onFile }) {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: (accepted) => { if (accepted[0]) onFile(accepted[0]) },
    accept: { 'application/pdf': ['.pdf'] },
    maxFiles: 1,
    multiple: false,
  })

  return (
    <div className={`dropzone${isDragActive ? ' dropzone--active' : ''}`} {...getRootProps()}>
      <input {...getInputProps()} />
      <div className="dropzone__icon">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="12" y1="18" x2="12" y2="12" />
          <line x1="9" y1="15" x2="15" y2="15" />
        </svg>
      </div>
      <p className="dropzone__label">
        {isDragActive ? 'Drop the PDF here' : 'Drag & drop a purchase order PDF'}
      </p>
      <span className="dropzone__hint">or click to browse — PDF only</span>
    </div>
  )
}

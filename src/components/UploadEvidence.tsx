import { useState } from 'react'
import { ApiConfig, EvidenceItem } from '../services/api'
import EvidenceApiService from '../services/api'
import './UploadEvidence.css'

interface UploadEvidenceProps {
  apiConfig: ApiConfig
}

function UploadEvidence({ apiConfig }: UploadEvidenceProps) {
  const [file, setFile] = useState<File | null>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [uploading, setUploading] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [uploadedEvidence, setUploadedEvidence] = useState<EvidenceItem | null>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0]
      setFile(selectedFile)
      if (!name) {
        setName(selectedFile.name)
      }
      setMessage(null)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!file) {
      setMessage({ type: 'error', text: 'Please select a file to upload' })
      return
    }

    if (!name.trim()) {
      setMessage({ type: 'error', text: 'Please enter a name for the evidence' })
      return
    }

    setUploading(true)
    setMessage(null)

    try {
      const apiService = new EvidenceApiService(apiConfig)
      const evidence: EvidenceItem = {
        name: name.trim(),
        description: description.trim() || undefined,
        file,
      }

      const result = await apiService.uploadEvidence(evidence)
      setUploadedEvidence({ ...evidence, id: result.id || result.evidenceId })
      setMessage({
        type: 'success',
        text: `Evidence uploaded successfully! ID: ${result.id || result.evidenceId || 'N/A'}`,
      })

      // Reset form
      setFile(null)
      setName('')
      setDescription('')
      const fileInput = document.getElementById('evidence-file') as HTMLInputElement
      if (fileInput) fileInput.value = ''
    } catch (error: any) {
      setMessage({
        type: 'error',
        text: error.message || 'Failed to upload evidence',
      })
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="upload-evidence">
      <h2>Upload Evidence</h2>

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="evidence-file">Select File</label>
          <input
            id="evidence-file"
            type="file"
            onChange={handleFileChange}
            disabled={uploading}
            required
          />
          {file && (
            <div className="file-info">
              <span className="file-name">{file.name}</span>
              <span className="file-size">
                {(file.size / 1024 / 1024).toFixed(2)} MB
              </span>
            </div>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="evidence-name">Evidence Name *</label>
          <input
            id="evidence-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter evidence name"
            disabled={uploading}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="evidence-description">Description</label>
          <textarea
            id="evidence-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional description"
            disabled={uploading}
            rows={3}
          />
        </div>

        <button type="submit" className="submit-button" disabled={uploading}>
          {uploading ? 'Uploading...' : 'Upload Evidence'}
        </button>
      </form>

      {message && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

      {uploadedEvidence && (
        <div className="uploaded-info">
          <p><strong>Last uploaded:</strong></p>
          <p>Name: {uploadedEvidence.name}</p>
          {uploadedEvidence.id && <p>ID: {uploadedEvidence.id}</p>}
        </div>
      )}
    </div>
  )
}

export default UploadEvidence

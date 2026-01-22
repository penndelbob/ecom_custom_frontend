import { useState, useEffect } from 'react'
import { ApiConfig, Case } from '../services/api'
import EvidenceApiService from '../services/api'
import './AssignToCase.css'

interface AssignToCaseProps {
  apiConfig: ApiConfig
}

function AssignToCase({ apiConfig }: AssignToCaseProps) {
  const [evidenceId, setEvidenceId] = useState('')
  const [cases, setCases] = useState<Case[]>([])
  const [selectedCaseId, setSelectedCaseId] = useState('')
  const [loading, setLoading] = useState(false)
  const [assigning, setAssigning] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    loadCases()
  }, [])

  const loadCases = async () => {
    setLoading(true)
    setMessage(null)
    try {
      const apiService = new EvidenceApiService(apiConfig)
      const casesList = await apiService.getCases()
      setCases(casesList)
    } catch (error: any) {
      setMessage({
        type: 'error',
        text: `Failed to load cases: ${error.message}`,
      })
    } finally {
      setLoading(false)
    }
  }

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!evidenceId.trim()) {
      setMessage({ type: 'error', text: 'Please enter an evidence ID' })
      return
    }

    if (!selectedCaseId) {
      setMessage({ type: 'error', text: 'Please select a case' })
      return
    }

    setAssigning(true)
    setMessage(null)

    try {
      const apiService = new EvidenceApiService(apiConfig)
      await apiService.assignToCase(evidenceId.trim(), selectedCaseId)
      setMessage({
        type: 'success',
        text: `Evidence successfully assigned to case!`,
      })
      setEvidenceId('')
      setSelectedCaseId('')
    } catch (error: any) {
      setMessage({
        type: 'error',
        text: error.message || 'Failed to assign evidence to case',
      })
    } finally {
      setAssigning(false)
    }
  }

  return (
    <div className="assign-to-case">
      <h2>Assign to Case</h2>

      <form onSubmit={handleAssign}>
        <div className="form-group">
          <label htmlFor="evidence-id">Evidence ID *</label>
          <input
            id="evidence-id"
            type="text"
            value={evidenceId}
            onChange={(e) => setEvidenceId(e.target.value)}
            placeholder="Enter evidence ID from upload"
            disabled={assigning}
            required
          />
          <small className="help-text">
            Use the ID from a successful upload above
          </small>
        </div>

        <div className="form-group">
          <label htmlFor="case-select">Select Case *</label>
          <div className="select-wrapper">
            <select
              id="case-select"
              value={selectedCaseId}
              onChange={(e) => setSelectedCaseId(e.target.value)}
              disabled={assigning || loading}
              required
            >
              <option value="">-- Select a case --</option>
              {cases.map((caseItem) => (
                <option key={caseItem.id} value={caseItem.id}>
                  {caseItem.name} {caseItem.number && `(${caseItem.number})`}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={loadCases}
              className="refresh-button"
              disabled={loading}
              title="Refresh cases list"
            >
              {loading ? '⟳' : '↻'}
            </button>
          </div>
          {cases.length === 0 && !loading && (
            <small className="help-text warning">
              No cases found. Click refresh to reload.
            </small>
          )}
        </div>

        <button type="submit" className="submit-button" disabled={assigning}>
          {assigning ? 'Assigning...' : 'Assign to Case'}
        </button>
      </form>

      {message && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}
    </div>
  )
}

export default AssignToCase

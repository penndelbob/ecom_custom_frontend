import { useState } from 'react'
import { ApiConfig } from '../services/api'
import EvidenceApiService from '../services/api'
import './ShareEvidence.css'

interface ShareEvidenceProps {
  apiConfig: ApiConfig
}

function ShareEvidence({ apiConfig }: ShareEvidenceProps) {
  const [evidenceId, setEvidenceId] = useState('')
  const [users, setUsers] = useState('')
  const [groups, setGroups] = useState('')
  const [permissions, setPermissions] = useState('read')
  const [sharing, setSharing] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const handleShare = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!evidenceId.trim()) {
      setMessage({ type: 'error', text: 'Please enter an evidence ID' })
      return
    }

    const userList = users
      .split(',')
      .map((u) => u.trim())
      .filter((u) => u.length > 0)
    const groupList = groups
      .split(',')
      .map((g) => g.trim())
      .filter((g) => g.length > 0)

    if (userList.length === 0 && groupList.length === 0) {
      setMessage({
        type: 'error',
        text: 'Please enter at least one user email or group name',
      })
      return
    }

    setSharing(true)
    setMessage(null)

    try {
      const apiService = new EvidenceApiService(apiConfig)
      const shareData: any = {
        permissions,
      }

      if (userList.length > 0) {
        shareData.users = userList
      }

      if (groupList.length > 0) {
        shareData.groups = groupList
      }

      await apiService.shareEvidence(evidenceId.trim(), shareData)
      setMessage({
        type: 'success',
        text: `Evidence successfully shared!`,
      })
      setEvidenceId('')
      setUsers('')
      setGroups('')
    } catch (error: any) {
      setMessage({
        type: 'error',
        text: error.message || 'Failed to share evidence',
      })
    } finally {
      setSharing(false)
    }
  }

  return (
    <div className="share-evidence">
      <h2>Share Evidence</h2>

      <form onSubmit={handleShare}>
        <div className="form-group">
          <label htmlFor="share-evidence-id">Evidence ID *</label>
          <input
            id="share-evidence-id"
            type="text"
            value={evidenceId}
            onChange={(e) => setEvidenceId(e.target.value)}
            placeholder="Enter evidence ID"
            disabled={sharing}
            required
          />
          <small className="help-text">
            Use the ID from a successful upload
          </small>
        </div>

        <div className="form-group">
          <label htmlFor="share-users">User Emails</label>
          <input
            id="share-users"
            type="text"
            value={users}
            onChange={(e) => setUsers(e.target.value)}
            placeholder="user1@example.com, user2@example.com"
            disabled={sharing}
          />
          <small className="help-text">
            Comma-separated list of user email addresses
          </small>
        </div>

        <div className="form-group">
          <label htmlFor="share-groups">Group Names</label>
          <input
            id="share-groups"
            type="text"
            value={groups}
            onChange={(e) => setGroups(e.target.value)}
            placeholder="group1, group2"
            disabled={sharing}
          />
          <small className="help-text">
            Comma-separated list of group names
          </small>
        </div>

        <div className="form-group">
          <label htmlFor="share-permissions">Permissions *</label>
          <select
            id="share-permissions"
            value={permissions}
            onChange={(e) => setPermissions(e.target.value)}
            disabled={sharing}
            required
          >
            <option value="read">Read Only</option>
            <option value="write">Read & Write</option>
            <option value="admin">Admin</option>
          </select>
        </div>

        <button type="submit" className="submit-button" disabled={sharing}>
          {sharing ? 'Sharing...' : 'Share Evidence'}
        </button>
      </form>

      {message && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

      <div className="share-info">
        <p><strong>Note:</strong></p>
        <ul>
          <li>Enter at least one user email or group name</li>
          <li>You can share with both users and groups simultaneously</li>
          <li>Permissions determine what actions recipients can perform</li>
        </ul>
      </div>
    </div>
  )
}

export default ShareEvidence

import { useState, useEffect } from 'react'
import { ApiConfig } from '../services/api'
import EvidenceApiService from '../services/api'
import './ConfigPanel.css'

interface ConfigPanelProps {
  config: ApiConfig
  onSave: (config: ApiConfig) => void
  isConfigured: boolean
}

function ConfigPanel({ config, onSave, isConfigured }: ConfigPanelProps) {
  const [localConfig, setLocalConfig] = useState<ApiConfig>(config)
  const [isExpanded, setIsExpanded] = useState(!isConfigured)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ success: boolean; message: string; details?: any } | null>(null)
  const [testEmail, setTestEmail] = useState('')
  const [testingEmail, setTestingEmail] = useState(false)
  const [emailTestResult, setEmailTestResult] = useState<{ 
    success: boolean
    message: string
    userId?: string
    userData?: any
    fullResponse?: any
    details?: any
  } | null>(null)

  useEffect(() => {
    setLocalConfig(config)
  }, [config])

  const handleChange = (field: keyof ApiConfig, value: string) => {
    setLocalConfig((prev) => ({ ...prev, [field]: value }))
  }

  const normalizeUrl = (url: string): string => {
    let normalized = url.trim()
    if (!normalized.startsWith('http://') && !normalized.startsWith('https://')) {
      normalized = `https://${normalized}`
    }
    // Remove trailing slash
    normalized = normalized.replace(/\/$/, '')
    // If it's just the domain (e.g., demo.evidence.com), add /api
    // But don't modify if it already has /api or /oauth in it
    if (!normalized.includes('/api') && !normalized.includes('/oauth')) {
      normalized = `${normalized}/api`
    }
    return normalized
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    // Normalize the URL before saving
    const normalizedConfig = {
      ...localConfig,
      baseUrl: normalizeUrl(localConfig.baseUrl),
    }
    onSave(normalizedConfig)
    setIsExpanded(false)
  }

  const handleTestConnection = async () => {
    // Validate required fields are filled
    if (!localConfig.baseUrl || !localConfig.clientId || !localConfig.clientSecret || !localConfig.partnerId) {
      setTestResult({
        success: false,
        message: 'Please fill in all required fields before testing',
      })
      return
    }

    setTesting(true)
    setTestResult(null)

    try {
      // Normalize URL for testing
      const normalizedConfig = {
        ...localConfig,
        baseUrl: normalizeUrl(localConfig.baseUrl),
      }
      
      const apiService = new EvidenceApiService(normalizedConfig)
      const result = await apiService.testConnection()
      setTestResult(result)
    } catch (error: any) {
      setTestResult({
        success: false,
        message: `Test failed: ${error.message}`,
        details: error,
      })
    } finally {
      setTesting(false)
    }
  }

  const handleTestEmailLookup = async () => {
    if (!testEmail.trim()) {
      setEmailTestResult({
        success: false,
        message: 'Please enter an email address',
      })
      return
    }

    // Validate required fields are filled
    if (!localConfig.baseUrl || !localConfig.clientId || !localConfig.clientSecret || !localConfig.partnerId || !localConfig.agencyId) {
      setEmailTestResult({
        success: false,
        message: 'Please fill in all required fields (including Agency ID) before testing',
      })
      return
    }

    setTestingEmail(true)
    setEmailTestResult(null)

    try {
      const normalizedConfig = {
        ...localConfig,
        baseUrl: normalizeUrl(localConfig.baseUrl),
      }
      
      const apiService = new EvidenceApiService(normalizedConfig)
      const result = await apiService.testGetUserByEmail(testEmail.trim())
      setEmailTestResult(result)
    } catch (error: any) {
      setEmailTestResult({
        success: false,
        message: `Test failed: ${error.message}`,
        details: error,
      })
    } finally {
      setTestingEmail(false)
    }
  }

  return (
    <div className="config-panel">
      <div className="config-header" onClick={() => setIsExpanded(!isExpanded)}>
        <h2>API Configuration</h2>
        <span className="toggle-icon">{isExpanded ? '▼' : '▶'}</span>
        {isConfigured && (
          <span className="status-badge configured">Configured</span>
        )}
      </div>

      {isExpanded && (
        <form onSubmit={handleSubmit} className="config-form">
          <div className="form-group">
            <label htmlFor="baseUrl">Evidence.com Instance URL</label>
            <input
              id="baseUrl"
              type="text"
              value={localConfig.baseUrl}
              onChange={(e) => handleChange('baseUrl', e.target.value)}
              placeholder="demo.evidence.com or https://demo.evidence.com/api"
              required
            />
            <small className="help-text">
              Your Evidence.com instance domain (e.g., "demo.evidence.com"). 
              The app will automatically add "/api" to create the API base URL.
              You can also enter the full API URL: "https://demo.evidence.com/api"
            </small>
          </div>

          <div className="form-group">
            <label htmlFor="clientId">Client ID</label>
            <input
              id="clientId"
              type="text"
              value={localConfig.clientId}
              onChange={(e) => handleChange('clientId', e.target.value)}
              placeholder="Your Client ID"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="clientSecret">Client Secret</label>
            <input
              id="clientSecret"
              type="password"
              value={localConfig.clientSecret}
              onChange={(e) => handleChange('clientSecret', e.target.value)}
              placeholder="Your Client Secret"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="partnerId">Partner ID</label>
            <input
              id="partnerId"
              type="text"
              value={localConfig.partnerId}
              onChange={(e) => handleChange('partnerId', e.target.value)}
              placeholder="Your Partner ID"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="agencyId">Agency ID</label>
            <input
              id="agencyId"
              type="text"
              value={localConfig.agencyId || ''}
              onChange={(e) => handleChange('agencyId', e.target.value)}
              placeholder="Your Agency ID (UUID)"
            />
            <small className="help-text">
              Required for uploading evidence. Find this in your Evidence.com agency settings.
            </small>
          </div>

          <div className="form-group">
            <label htmlFor="userEmail">Your Email Address (Optional)</label>
            <input
              id="userEmail"
              type="email"
              value={localConfig.userEmail || ''}
              onChange={(e) => handleChange('userEmail', e.target.value)}
              placeholder="your.email@example.com"
            />
            <small className="help-text">
              Optional: Your email address. If provided, the app will look up your user ID and use it as the evidence owner when uploading. This ensures the "Owner" field in Evidence.com is populated correctly.
            </small>
          </div>

          <div className="form-group" style={{ 
            borderTop: '1px solid #ddd', 
            paddingTop: '20px', 
            marginTop: '20px' 
          }}>
            <label htmlFor="testEmail" style={{ fontWeight: 'bold', marginBottom: '8px', display: 'block' }}>
              Test User Lookup by Email
            </label>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
              <input
                id="testEmail"
                type="email"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="Enter email address (e.g., user@example.com)"
                style={{ flex: 1 }}
                disabled={testingEmail}
              />
              <button
                type="button"
                onClick={handleTestEmailLookup}
                className="test-button"
                disabled={testingEmail || !testEmail.trim()}
                style={{ whiteSpace: 'nowrap' }}
              >
                {testingEmail ? 'Looking up...' : 'Lookup User'}
              </button>
            </div>
            <small className="help-text" style={{ display: 'block', marginTop: '4px' }}>
              Test the user lookup API to find a user ID by email address. This helps verify the API endpoint and response format.
            </small>

            {emailTestResult && (
              <div className={`test-result ${emailTestResult.success ? 'success' : 'error'}`} style={{ marginTop: '12px' }}>
                <div className="test-result-header">
                  <strong>{emailTestResult.success ? '✓' : '✗'}</strong>
                  <span>{emailTestResult.message}</span>
                </div>
                {emailTestResult.userId && (
                  <div style={{ marginTop: '8px', padding: '8px', backgroundColor: '#f5f5f5', borderRadius: '4px' }}>
                    <strong>User ID:</strong> <code style={{ 
                      backgroundColor: '#fff', 
                      padding: '2px 6px', 
                      borderRadius: '3px',
                      fontFamily: 'monospace'
                    }}>{emailTestResult.userId}</code>
                  </div>
                )}
                {emailTestResult.userData && (
                  <details className="test-details" style={{ marginTop: '8px' }}>
                    <summary>User Data</summary>
                    <pre style={{ 
                      marginTop: '8px', 
                      padding: '8px', 
                      backgroundColor: '#f9f9f9', 
                      borderRadius: '4px',
                      overflow: 'auto',
                      maxHeight: '200px'
                    }}>{JSON.stringify(emailTestResult.userData, null, 2)}</pre>
                  </details>
                )}
                {(emailTestResult.fullResponse || emailTestResult.details) && (
                  <details className="test-details" style={{ marginTop: '8px' }}>
                    <summary>Full API Response</summary>
                    <pre style={{ 
                      marginTop: '8px', 
                      padding: '8px', 
                      backgroundColor: '#f9f9f9', 
                      borderRadius: '4px',
                      overflow: 'auto',
                      maxHeight: '300px'
                    }}>{JSON.stringify(emailTestResult.fullResponse || emailTestResult.details, null, 2)}</pre>
                  </details>
                )}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: '12px' }}>
            <button
              type="button"
              onClick={handleTestConnection}
              className="test-button"
              disabled={testing}
            >
              {testing ? 'Testing...' : 'Test Connection'}
            </button>
            <button type="submit" className="save-button">
              Save Configuration
            </button>
          </div>

          {testResult && (
            <div className={`test-result ${testResult.success ? 'success' : 'error'}`}>
              <div className="test-result-header">
                <strong>{testResult.success ? '✓' : '✗'}</strong>
                <span>{testResult.message}</span>
              </div>
              {testResult.details && (
                <details className="test-details">
                  <summary>Details</summary>
                  <pre>{JSON.stringify(testResult.details, null, 2)}</pre>
                </details>
              )}
            </div>
          )}

          <div className="config-help">
            <p>
              <strong>How to get your credentials:</strong>
            </p>
            <ol>
              <li>Log into your Evidence.com instance (e.g., https://yourorg.evidence.com)</li>
              <li>Navigate to <strong>Admin &gt; API Settings &gt; API Access Clients</strong></li>
              <li>Create a new API access client (or use an existing one)</li>
              <li>Copy the <strong>Client ID</strong>, <strong>Secret</strong>, and <strong>Partner ID</strong></li>
              <li>Note: The Secret is only shown once - save it securely!</li>
            </ol>
            <p style={{ marginTop: '12px' }}>
              <strong>Finding your instance URL:</strong> Check the URL you use to access Evidence.com. 
              The API URL is typically the same domain with "/api" or may be "https://api.evidence.com" 
              depending on your setup.
            </p>
          </div>
        </form>
      )}
    </div>
  )
}

export default ConfigPanel

import { useState, useEffect } from 'react'
import ConfigPanel from './components/ConfigPanel'
import UploadEvidence from './components/UploadEvidence'
import AssignToCase from './components/AssignToCase'
import ShareEvidence from './components/ShareEvidence'
import './App.css'

function App() {
  const [apiConfig, setApiConfig] = useState({
    baseUrl: 'https://api.evidence.com',
    clientId: '',
    clientSecret: '',
    partnerId: '',
    agencyId: '',
  })
  const [isConfigured, setIsConfigured] = useState(false)

  const handleConfigSave = (config: typeof apiConfig) => {
    setApiConfig(config)
    setIsConfigured(true)
    // Store in localStorage for persistence
    localStorage.setItem('evidenceApiConfig', JSON.stringify(config))
  }

  // Load config from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('evidenceApiConfig')
    if (saved) {
      try {
        const config = JSON.parse(saved)
        setApiConfig(config)
        if (config.clientId && config.clientSecret && config.partnerId) {
          setIsConfigured(true)
        }
        // agencyId is optional but recommended for uploads
      } catch (e) {
        console.error('Failed to load saved config', e)
      }
    }
  }, [])

  return (
    <div className="app">
      <header className="app-header">
        <h1>Evidence.com Frontend</h1>
        <p>Upload, assign, and share evidence</p>
      </header>

      <ConfigPanel
        config={apiConfig}
        onSave={handleConfigSave}
        isConfigured={isConfigured}
      />

      {isConfigured && (
        <div className="main-content">
          <div className="card">
            <UploadEvidence apiConfig={apiConfig} />
          </div>

          <div className="card">
            <AssignToCase apiConfig={apiConfig} />
          </div>

          <div className="card">
            <ShareEvidence apiConfig={apiConfig} />
          </div>
        </div>
      )}

      {!isConfigured && (
        <div className="info-message">
          <p>Please configure your API credentials above to get started.</p>
        </div>
      )}
    </div>
  )
}

export default App

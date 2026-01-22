import axios, { AxiosInstance } from 'axios'

export interface ApiConfig {
  baseUrl: string
  clientId: string
  clientSecret: string
  partnerId: string
  agencyId?: string  // Required for v2 ingestion API
  userEmail?: string  // Optional: email address to look up user ID for evidence ownership
}

export interface AccessToken {
  access_token: string
  token_type: string
  expires_in: number | string  // Can be string "14400" or number
  expires_on?: string
  not_before?: string
  version?: string
  entity?: {
    type: string
    id: string
    partner_id: string
  }
}

export interface EvidenceItem {
  id?: string
  name: string
  description?: string
  file?: File
  caseId?: string
  uniqueKey?: string  // Required for Evidence.com API to prevent duplicates
}

export interface Case {
  id: string
  name: string
  number?: string
}

class EvidenceApiService {
  private axiosInstance: AxiosInstance
  private config: ApiConfig
  private accessToken: string | null = null
  private tokenExpiry: number = 0
  private tokenEntity: { id?: string; partner_id?: string } | null = null
  private userId: string | null = null  // Cached user ID from email lookup
  private proxyBaseUrl: string = 'http://localhost:3001'

  constructor(config: ApiConfig) {
    // Normalize the base URL
    // If user enters just the domain (e.g., "demo.evidence.com"), 
    // assume they want the API base URL
    let baseUrl = config.baseUrl.trim()
    if (!baseUrl.startsWith('http://') && !baseUrl.startsWith('https://')) {
      baseUrl = `https://${baseUrl}`
    }
    // Remove trailing slash
    baseUrl = baseUrl.replace(/\/$/, '')
    
    // If the URL doesn't end with /api, add it (Evidence.com API base)
    // But don't add if it's already there or if it's a full path
    if (!baseUrl.includes('/api') && !baseUrl.includes('/oauth')) {
      baseUrl = `${baseUrl}/api`
    }
    
    this.config = { ...config, baseUrl }
    // Use proxy server to avoid CORS issues
    this.axiosInstance = axios.create({
      baseURL: this.proxyBaseUrl,
      headers: {
        'Content-Type': 'application/json',
      },
    })
  }

  /**
   * Test connection and authentication
   * Returns detailed error information for debugging
   */
  async testConnection(): Promise<{ success: boolean; message: string; details?: any }> {
    // Normalize the base URL (same logic as constructor)
    let baseUrl = this.config.baseUrl.trim()
    
    if (!baseUrl.startsWith('http://') && !baseUrl.startsWith('https://')) {
      baseUrl = `https://${baseUrl}`
    }
    // Remove trailing slash
    baseUrl = baseUrl.replace(/\/$/, '')
    
    // If the URL doesn't end with /api, add it (Evidence.com API base)
    if (!baseUrl.includes('/api') && !baseUrl.includes('/oauth')) {
      baseUrl = `${baseUrl}/api`
    }

    // Evidence.com uses /oauth2/token endpoint (baseUrl already has /api)
    const endpoint = `${baseUrl}/oauth2/token`

    try {
      // Use proxy server to avoid CORS - use configured axios instance
      const response = await this.axiosInstance.post('/api/proxy/oauth2/token', {
        baseUrl: this.config.baseUrl,
        client_id: this.config.clientId,
        client_secret: this.config.clientSecret,
      }, {
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        timeout: 10000,
      })

      if (response.data && response.data.access_token) {
        return {
          success: true,
          message: `✓ Authentication successful!`,
          details: {
            endpoint,
            tokenType: response.data.token_type,
            expiresIn: response.data.expires_in,
            partnerId: response.data.entity?.partner_id,
          },
        }
      }
    } catch (error: any) {
      if (error.response?.status === 401 || error.response?.status === 403) {
        return {
          success: false,
          message: `✗ Authentication failed: Invalid credentials`,
          details: {
            endpoint,
            status: error.response.status,
            error: error.response?.data || error.message,
          },
        }
      }
      if (error.response) {
        return {
          success: false,
          message: `✗ Connection error`,
          details: {
            endpoint,
            status: error.response.status,
            statusText: error.response.statusText,
            error: error.response.data || error.message,
          },
        }
      }
      // Check for CORS errors (common in browser)
      const isCorsError = !error.response && (
        error.message?.toLowerCase().includes('cors') ||
        error.message?.toLowerCase().includes('access-control') ||
        error.code === 'ERR_NETWORK' ||
        (error.message && !error.code && error.message.includes('Network'))
      )
      
      if (isCorsError) {
        return {
          success: false,
          message: `✗ CORS Error: Browser blocked the request. The Evidence.com API may not allow requests from this origin.`,
          details: {
            endpoint,
            error: error.message,
            code: error.code,
            suggestion: 'This might require a proxy server or server-side implementation. Check browser console (F12) for details.',
          },
        }
      }
      
      if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND' || error.code === 'ERR_NAME_NOT_RESOLVED') {
        return {
          success: false,
          message: `✗ Cannot connect to ${endpoint}. Check if the URL is correct.`,
          details: {
            endpoint,
            error: error.message,
            code: error.code,
          },
        }
      }
      
      return {
        success: false,
        message: `✗ Connection failed: ${error.message || 'Unknown error'}`,
        details: {
          endpoint,
          error: error.message,
          code: error.code,
          fullError: error.toString(),
        },
      }
    }

    return {
      success: false,
      message: '✗ Unexpected error during authentication',
      details: {
        endpoint,
      },
    }
  }

  /**
   * Test method: Look up user by email address
   * Returns parsed response with user ID
   */
  async testGetUserByEmail(email: string): Promise<{ 
    success: boolean
    message: string
    userId?: string
    userData?: any
    fullResponse?: any
    details?: any
  }> {
    const instance = await this.getAuthenticatedInstance()
    
    if (!this.config.agencyId) {
      return {
        success: false,
        message: 'Agency ID is required for user lookup',
      }
    }
    
    try {
      // Don't pre-encode the email - axios will handle URL encoding automatically
      // Pre-encoding causes double-encoding (bcurry@axon.com -> bcurry%40axon.com -> bcurry%2540axon.com)
      const response = await instance.get(
        `/api/proxy/v4/agencies/${this.config.agencyId}/users`,
        {
          params: {
            baseUrl: this.config.baseUrl,
            email: email, // Let axios encode this
            limit: '100',
            offset: '0',
          },
        }
      )
      
      // Log the full response for debugging
      console.log('User lookup API response:', {
        status: response.status,
        dataType: typeof response.data,
        isArray: Array.isArray(response.data),
        dataKeys: response.data ? Object.keys(response.data) : 'no data',
        fullData: response.data,
      })
      
      // Try different response structures - check recursively for arrays
      let userData = null
      let userId = null
      let usersArray = null
      
      // Helper function to find arrays in nested objects
      const findArray = (obj: any, depth = 0): any[] | null => {
        if (depth > 3) return null // Prevent infinite recursion
        if (Array.isArray(obj)) return obj.length > 0 ? obj : null
        if (obj && typeof obj === 'object') {
          for (const key of Object.keys(obj)) {
            if (Array.isArray(obj[key]) && obj[key].length > 0) {
              return obj[key]
            }
            const nested = findArray(obj[key], depth + 1)
            if (nested) return nested
          }
        }
        return null
      }
      
      // Check direct array
      if (response.data && Array.isArray(response.data) && response.data.length > 0) {
        console.log('Found users in direct array format:', response.data.length)
        usersArray = response.data
      } 
      // Check common nested structures
      else if (response.data?.data && Array.isArray(response.data.data) && response.data.data.length > 0) {
        console.log('Found users in data.data format:', response.data.data.length)
        usersArray = response.data.data
      } 
      else if (response.data?.users && Array.isArray(response.data.users) && response.data.users.length > 0) {
        console.log('Found users in data.users format:', response.data.users.length)
        usersArray = response.data.users
      } 
      else if (response.data?.items && Array.isArray(response.data.items) && response.data.items.length > 0) {
        console.log('Found users in data.items format:', response.data.items.length)
        usersArray = response.data.items
      } 
      else if (response.data?.results && Array.isArray(response.data.results) && response.data.results.length > 0) {
        console.log('Found users in data.results format:', response.data.results.length)
        usersArray = response.data.results
      }
      else if (response.data?.value && Array.isArray(response.data.value) && response.data.value.length > 0) {
        console.log('Found users in data.value format:', response.data.value.length)
        usersArray = response.data.value
      }
      else if (response.data?.content && Array.isArray(response.data.content) && response.data.content.length > 0) {
        console.log('Found users in data.content format:', response.data.content.length)
        usersArray = response.data.content
      }
      // Try recursive search for any array
      else {
        const found = findArray(response.data)
        if (found) {
          console.log('Found users array via recursive search:', found.length)
          usersArray = found
        } else {
          console.log('No users found in any expected format. Response structure:', {
            hasData: !!response.data,
            dataType: typeof response.data,
            isArray: Array.isArray(response.data),
            keys: response.data ? Object.keys(response.data) : [],
            sample: response.data ? JSON.stringify(response.data).substring(0, 200) : 'no data',
          })
        }
      }
      
      // Extract user data from found array
      if (usersArray && usersArray.length > 0) {
        userData = usersArray[0]
        // JSON:API format has id at root level, attributes contain user details
        // Try multiple possible ID field names
        userId = userData.id || userData.userId || userData.user_id || userData.uuid || userData.guid
        // Also check attributes if it's JSON:API format
        if (!userId && userData.attributes) {
          userId = userData.attributes.id || userData.attributes.userId || userData.attributes.externalId
        }
        console.log('Extracted user data:', {
          hasUserData: !!userData,
          userId,
          userDataKeys: userData ? Object.keys(userData) : [],
          hasAttributes: !!userData?.attributes,
          attributesKeys: userData?.attributes ? Object.keys(userData.attributes) : [],
        })
      }
      
      if (userId) {
        const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)
        return {
          success: true,
          message: `Found user: ${userId} ${isUUID ? '(Valid UUID format)' : '(Not UUID format)'}`,
          userId,
          userData,
          fullResponse: response.data,
        }
      } else {
        // Always return the full response so user can see what we received
        return {
          success: false,
          message: 'No user found with that email address. Check the Full API Response below to see the actual response structure.',
          fullResponse: response.data,
          details: {
            responseType: typeof response.data,
            isArray: Array.isArray(response.data),
            keys: response.data ? Object.keys(response.data) : [],
            status: response.status,
            statusText: response.statusText,
          },
        }
      }
    } catch (error: any) {
      return {
        success: false,
        message: `Error: ${error.message}`,
        details: error.response?.data || error,
      }
    }
  }

  /**
   * Get user ID by email and cache it for use in evidence uploads
   * This is called automatically if userEmail is configured
   */
  async getUserIdByEmail(email: string): Promise<string | null> {
    if (!this.config.agencyId) {
      console.warn('Agency ID is required for user lookup')
      return null
    }

    try {
      const instance = await this.getAuthenticatedInstance()
      const response = await instance.get(
        `/api/proxy/v4/agencies/${this.config.agencyId}/users`,
        {
          params: {
            baseUrl: this.config.baseUrl,
            email: email, // Let axios encode this
            limit: '100',
            offset: '0',
          },
        }
      )

      // Parse JSON:API format response
      let usersArray = null
      if (response.data?.data && Array.isArray(response.data.data) && response.data.data.length > 0) {
        usersArray = response.data.data
      } else if (response.data && Array.isArray(response.data) && response.data.length > 0) {
        usersArray = response.data
      }

      if (usersArray && usersArray.length > 0) {
        const userData = usersArray[0]
        const userId = userData.id || userData.userId || userData.user_id
        if (userId) {
          this.userId = userId
          console.log('Cached user ID from email lookup:', userId)
          return userId
        }
      }

      console.warn('No user found with email:', email)
      return null
    } catch (error: any) {
      console.error('Failed to get user ID by email:', error.message)
      return null
    }
  }

  /**
   * Authenticate and get access token
   */
  async authenticate(): Promise<string> {
    // Check if we have a valid token
    if (this.accessToken && Date.now() < this.tokenExpiry) {
      return this.accessToken
    }

    try {
      // Use proxy server to avoid CORS
      const response = await axios.post(`${this.proxyBaseUrl}/api/proxy/oauth2/token`, {
        baseUrl: this.config.baseUrl,
        client_id: this.config.clientId,
        client_secret: this.config.clientSecret,
      }, {
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
      })

      if (response.data && response.data.access_token) {
        const tokenData: AccessToken = response.data
        this.accessToken = tokenData.access_token
        
        // Store entity information for use in API calls (e.g., uploadedBy)
        if (tokenData.entity) {
          this.tokenEntity = {
            id: tokenData.entity.id,
            partner_id: tokenData.entity.partner_id,
          }
        }
        
        // expires_in is returned as a string, parse it
        const expiresIn = typeof tokenData.expires_in === 'string' 
          ? parseInt(tokenData.expires_in, 10) 
          : (tokenData.expires_in || 14400)
        
        // Set expiry to 5 minutes before actual expiry for safety
        this.tokenExpiry = Date.now() + (expiresIn - 300) * 1000
        
        return this.accessToken
      }
      
      throw new Error('No access token in response')
    } catch (error: any) {
      throw new Error(
        `Authentication failed: ${error.response?.data?.error || error.response?.data?.error_description || error.message}`
      )
    }
  }

  /**
   * Get authenticated axios instance
   */
  private async getAuthenticatedInstance(): Promise<AxiosInstance> {
    const token = await this.authenticate()
    // Create a new instance for proxy requests with auth token
    const proxyInstance = axios.create({
      baseURL: this.proxyBaseUrl,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    })
    return proxyInstance
  }

  /**
   * Upload evidence file using Evidence.com v2 ingestion API
   * Multi-step process: create evidence -> attach file -> upload blocks -> complete file -> complete evidence
   */
  async uploadEvidence(evidence: EvidenceItem): Promise<any> {
    const instance = await this.getAuthenticatedInstance()

    if (!evidence.file) {
      throw new Error('File is required for upload')
    }

    if (!this.config.agencyId) {
      throw new Error('Agency ID is required. Please configure it in API settings.')
    }

    // Get user ID if email is configured and we don't have it cached
    console.log('User ID lookup check:', {
      hasUserEmail: !!this.config.userEmail,
      userEmail: this.config.userEmail,
      hasCachedUserId: !!this.userId,
      cachedUserId: this.userId,
    })
    
    if (this.config.userEmail && !this.userId) {
      console.log('Looking up user ID for email:', this.config.userEmail)
      const lookedUpUserId = await this.getUserIdByEmail(this.config.userEmail)
      console.log('Lookup result:', lookedUpUserId)
    }

    // Use cached user ID if available, otherwise fall back to system user ID
    const ownerUserId = this.userId || '00000000-0000-0000-0001-000000000000'
    console.log('Using owner user ID:', ownerUserId, '(cached:', this.userId, ')')

    try {
      // Step 1: Create evidence
      // Based on working SDK example: uploadedBy is automatically extracted from auth token!
      // Structure: metadata.title (not name), metadata.relationships.actor.owner.user.id for owner
      // agencyId only in URL path, not in body
      const uniqueKey = evidence.uniqueKey || `evidence-${Date.now()}-${Math.random().toString(36).substring(7)}`
      
      const createEvidenceBody: any = {
        ingestion: {
          uniqueKey: uniqueKey,
          // agencyId is in URL path, not in body
        },
        metadata: {
          title: evidence.name, // Use 'title' not 'name'
          ...(evidence.description && { description: evidence.description }),
          relationships: {
            actor: {
              owner: {
                user: {
                  id: ownerUserId // Use looked-up user ID or fallback to system ID
                }
              }
            }
          }
        },
      }

      const createResponse = await instance.post(
        `/api/proxy/v2/ingestion/agency/${this.config.agencyId}/create-evidence`,
        createEvidenceBody,
        {
          params: {
            baseUrl: this.config.baseUrl,
          },
        }
      )

      const evidenceId = createResponse.data.id || createResponse.data.evidenceId
      if (!evidenceId) {
        throw new Error('Failed to create evidence: No evidence ID returned')
      }

      // Step 2: Attach file
      // Based on working SDK example: needs ingestion.uniqueKey, name, size, and mediaType
      // Use same uniqueKey from create-evidence step
      const fileMimeType = evidence.file.type || 'application/octet-stream'
      
      // Determine mediaType structure based on file type
      // Error shows API expects mediaType.other.mimeType (not signature)
      let mediaType: any
      if (fileMimeType.startsWith('video/')) {
        mediaType = {
          video: {
            mimeType: fileMimeType
          }
        }
      } else {
        // For non-video files (audio, images, documents, etc.)
        // API expects mediaType.other.mimeType
        mediaType = {
          other: {
            mimeType: fileMimeType
          }
        }
      }
      
      const attachFileResponse = await instance.post(
        `/api/proxy/v2/ingestion/agency/${this.config.agencyId}/evidence/${evidenceId}/attach-file`,
        {
          ingestion: {
            uniqueKey: uniqueKey, // Same uniqueKey from create-evidence
          },
          name: evidence.file.name,
          size: evidence.file.size,
          mediaType: mediaType,
        },
        {
          params: {
            baseUrl: this.config.baseUrl,
          },
        }
      )

      const fileId = attachFileResponse.data.id || attachFileResponse.data.fileId
      if (!fileId) {
        throw new Error('Failed to attach file: No file ID returned')
      }

      // Step 3: Upload file in blocks (chunks)
      // write-block requires: raw binary bytes + X-File-Block header with metadata
      const file = evidence.file
      const chunkSize = 5 * 1024 * 1024 // 5MB chunks (minimum for non-final blocks)
      const totalChunks = Math.ceil(file.size / chunkSize)
      const blockHashes: string[] = []

      for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
        const start = chunkIndex * chunkSize
        const end = Math.min(start + chunkSize, file.size)
        const chunk = file.slice(start, end)

        // Calculate SHA256 hash of the chunk
        const blockHash = await this.calculateSHA256(chunk)
        blockHashes.push(blockHash)

        // Create X-File-Block header (base64-encoded JSON)
        const blockMetadata = {
          index: chunkIndex,
          size: chunk.size,
          blockHash: {
            val: blockHash,
            alg: 'sha256'
          }
        }
        const blockHeader = btoa(JSON.stringify(blockMetadata))
        
        // Debug logging
        console.log(`Block ${chunkIndex + 1}/${totalChunks}:`, {
          size: chunk.size,
          hash: blockHash.substring(0, 20) + '...',
          hashLength: blockHash.length,
          metadata: blockMetadata
        })

        // Upload as raw binary (application/octet-stream)
        // Send the Blob directly - axios handles Blob correctly for binary uploads
        const writeBlockResponse = await instance.post(
          `/api/proxy/v2/ingestion/agency/${this.config.agencyId}/evidence/${evidenceId}/file/${fileId}/write-block`,
          chunk, // Send Blob directly
          {
            params: {
              baseUrl: this.config.baseUrl,
            },
            headers: {
              'Content-Type': 'application/octet-stream',
              'X-File-Block': blockHeader,
            },
            responseType: 'json', // Response is still JSON
          }
        )
        
        console.log(`Write-block ${chunkIndex + 1} response:`, writeBlockResponse.data)
      }

      // Small delay to allow API to process the last block before completing
      // This is especially important for the final block
      await new Promise(resolve => setTimeout(resolve, 500))

      // Step 4: Complete file
      // Try with ingestion.uniqueKey in body (some APIs require this even if not shown in SDK)
      // The API validates blocks internally from the X-File-Block headers sent during write-block
      const completeFileResponse = await instance.post(
        `/api/proxy/v2/ingestion/agency/${this.config.agencyId}/evidence/${evidenceId}/file/${fileId}/complete-file`,
        {
          ingestion: {
            uniqueKey: uniqueKey,
          },
        },
        {
          params: {
            baseUrl: this.config.baseUrl,
          },
        }
      )
      
      console.log('Complete-file response:', completeFileResponse.data)

      // Step 5: Complete evidence
      // Based on SDK example: needs ingestion.uniqueKey and metadata with relationships.actor.owner.user.id
      // No uploadedBy field needed - it's derived from the relationships or auth token
      const completeResponse = await instance.post(
        `/api/proxy/v2/ingestion/agency/${this.config.agencyId}/evidence/${evidenceId}/complete-evidence`,
        {
          ingestion: {
            uniqueKey: uniqueKey,
          },
          metadata: {
            title: evidence.name,
            ...(evidence.description && { description: evidence.description }),
            relationships: {
              actor: {
                owner: {
                  user: {
                    id: ownerUserId // Use looked-up user ID or fallback to system ID (same as create-evidence)
                  }
                }
              }
            },
          },
        },
        {
          params: {
            baseUrl: this.config.baseUrl,
          },
        }
      )

      return {
        id: evidenceId,
        fileId: fileId,
        ...completeResponse.data,
      }
    } catch (error: any) {
      // Extract more detailed error information
      const errorMessage = error.response?.data?.message || 
                           error.response?.data?.error || 
                           error.response?.data?.error_description ||
                           error.message
      
      // Include validation errors if present
      const validationErrors = error.response?.data?.errors || 
                              error.response?.data?.validationErrors
      
      let fullError = `Upload failed: ${errorMessage}`
      
      if (validationErrors) {
        fullError += `\nValidation errors: ${JSON.stringify(validationErrors)}`
      }
      
      // Include the full response for debugging
      if (error.response?.data) {
        console.error('Evidence.com API Error Response:', error.response.data)
        console.error('Error reasons:', error.response.data.reasons)
        console.error('Error context:', error.response.data.context)
        fullError += `\n\nFull error response: ${JSON.stringify(error.response.data, null, 2)}`
        
        // Show reasons if available
        if (error.response.data.reasons && Array.isArray(error.response.data.reasons)) {
          fullError += `\n\nReasons: ${error.response.data.reasons.map((r: any) => JSON.stringify(r)).join(', ')}`
        }
      }
      
      // Log the step that failed
      if (error.config?.url) {
        console.error('Failed at step:', error.config.url)
      }
      
      // Log what we sent
      if (error.config?.data) {
        console.error('Request body we sent:', JSON.stringify(error.config.data, null, 2))
      }
      
      throw new Error(fullError)
    }
  }

  /**
   * Calculate SHA256 hash of a blob
   * Returns hex string (common format for APIs)
   */
  private async calculateSHA256(blob: Blob): Promise<string> {
    const arrayBuffer = await blob.arrayBuffer()
    const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer)
    const hashArray = Array.from(new Uint8Array(hashBuffer))
    // Return hex format (most APIs prefer hex over base64)
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
    return hashHex
  }

  /**
   * Convert File/Blob to ArrayBuffer
   */
  private fileToArrayBuffer(file: Blob): Promise<ArrayBuffer> {
    return file.arrayBuffer()
  }

  /**
   * Get list of cases
   * Note: The correct Evidence.com API endpoint for cases is not yet known.
   * This method is a placeholder and may need to be updated based on API documentation.
   */
  async getCases(): Promise<Case[]> {
    // TODO: Find the correct Evidence.com API endpoint for listing cases
    // For now, return empty array with a note
    console.warn('Cases endpoint not yet implemented - need Evidence.com API documentation')
    return []
    
    // Uncomment and update when the correct endpoint is known:
    /*
    const instance = await this.getAuthenticatedInstance()
    try {
      const response = await instance.get('/api/proxy/v2/...', {
        params: {
          baseUrl: this.config.baseUrl,
        },
      })
      return response.data.items || response.data || []
    } catch (error: any) {
      throw new Error(
        `Failed to fetch cases: ${error.response?.data?.message || error.message}`
      )
    }
    */
  }

  /**
   * Assign evidence to a case
   */
  async assignToCase(evidenceId: string, caseId: string): Promise<any> {
    const instance = await this.getAuthenticatedInstance()

    try {
      const response = await instance.post(
        `/api/proxy/v1/evidence/${evidenceId}/assign`,
        {
          baseUrl: this.config.baseUrl,
          caseId,
        }
      )
      return response.data
    } catch (error: any) {
      throw new Error(
        `Assignment failed: ${error.response?.data?.message || error.message}`
      )
    }
  }

  /**
   * Share evidence with users or groups
   */
  async shareEvidence(
    evidenceId: string,
    shareWith: { users?: string[]; groups?: string[]; permissions: string }
  ): Promise<any> {
    const instance = await this.getAuthenticatedInstance()

    try {
      const response = await instance.post(
        `/api/proxy/v1/evidence/${evidenceId}/share`,
        {
          baseUrl: this.config.baseUrl,
          ...shareWith,
        }
      )
      return response.data
    } catch (error: any) {
      throw new Error(
        `Sharing failed: ${error.response?.data?.message || error.message}`
      )
    }
  }

  /**
   * Get list of evidence items
   */
  async getEvidenceList(): Promise<EvidenceItem[]> {
    const instance = await this.getAuthenticatedInstance()

    try {
      const response = await instance.get('/api/proxy/v1/evidence', {
        params: {
          baseUrl: this.config.baseUrl,
        },
      })
      return response.data.items || response.data || []
    } catch (error: any) {
      throw new Error(
        `Failed to fetch evidence: ${error.response?.data?.message || error.message}`
      )
    }
  }
}

export default EvidenceApiService

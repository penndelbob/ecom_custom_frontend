import express from 'express';
import cors from 'cors';
import axios from 'axios';
import multer from 'multer';

const app = express();
const PORT = 3001;

// Enable CORS for all routes
app.use(cors());

// Handle raw binary data for write-block endpoint
app.use(express.raw({ 
  type: 'application/octet-stream',
  limit: '32mb' // Max block size per API docs
}));

// Handle JSON and form data
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Configure multer for file uploads (memory storage)
const upload = multer({ storage: multer.memoryStorage() });

// Proxy endpoint for OAuth token
app.post('/api/proxy/oauth2/token', async (req, res) => {
  try {
    const { baseUrl, client_id, client_secret } = req.body;

    if (!baseUrl || !client_id || !client_secret) {
      return res.status(400).json({ 
        error: 'Missing required parameters: baseUrl, client_id, client_secret' 
      });
    }

    // Normalize baseUrl
    let normalizedUrl = baseUrl.trim();
    if (!normalizedUrl.startsWith('http://') && !normalizedUrl.startsWith('https://')) {
      normalizedUrl = `https://${normalizedUrl}`;
    }
    normalizedUrl = normalizedUrl.replace(/\/$/, '');
    
    if (!normalizedUrl.includes('/api') && !normalizedUrl.includes('/oauth')) {
      normalizedUrl = `${normalizedUrl}/api`;
    }

    const endpoint = `${normalizedUrl}/oauth2/token`;

    // Forward the request to Evidence.com
    const formData = new URLSearchParams();
    formData.append('grant_type', 'client_credentials');
    formData.append('client_id', client_id);
    formData.append('client_secret', client_secret);

    const response = await axios.post(endpoint, formData, {
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      timeout: 10000,
    });

    res.json(response.data);
  } catch (error) {
    console.error('Proxy error:', error.message);
    if (error.response) {
      res.status(error.response.status).json(error.response.data);
    } else {
      res.status(500).json({ 
        error: error.message || 'Proxy request failed' 
      });
    }
  }
});

// Generic proxy endpoint for other API calls
// Use app.use to match all routes under /api/proxy (oauth2/token is handled separately above)
app.use('/api/proxy', upload.single('file'), async (req, res, next) => {
  // Skip OAuth endpoint (handled separately above)
  if (req.path === '/oauth2/token' && req.method === 'POST') {
    return next();
  }
  
  // Declare targetUrl outside try block so it's accessible in catch
  let targetUrl = '';
  
  try {
    // Get baseUrl from query params (works for all methods), header, or body
    // Query params work best for multipart/form-data since headers can be problematic
    const baseUrl = req.query?.baseUrl ||
                    req.headers['x-base-url'] || 
                    req.headers['X-Base-URL'] ||
                    req.body?.baseUrl;
    // Get the target path (everything after /api/proxy)
    const targetPath = req.path;
    
    // Debug logging
    console.log(`[${req.method}] ${req.path}`);
    console.log('Content-Type:', req.headers['content-type'] || req.headers['Content-Type'] || 'not set');
    console.log('Headers:', Object.keys(req.headers).filter(k => k.toLowerCase().includes('base')));
    console.log('Query:', req.query);
    console.log('Body type:', typeof req.body, 'is Buffer:', Buffer.isBuffer(req.body));
    console.log('Body keys:', Object.keys(req.body || {}));
    
    if (!baseUrl) {
      console.error('Missing baseUrl - available:', {
        headers: Object.keys(req.headers),
        query: req.query,
        bodyKeys: Object.keys(req.body || {})
      });
      return res.status(400).json({ 
        error: 'Missing baseUrl parameter',
        debug: {
          hasHeader: !!req.headers['x-base-url'],
          hasQuery: !!req.query?.baseUrl,
          hasBody: !!req.body?.baseUrl
        }
      });
    }

    let normalizedUrl = baseUrl.trim();
    if (!normalizedUrl.startsWith('http://') && !normalizedUrl.startsWith('https://')) {
      normalizedUrl = `https://${normalizedUrl}`;
    }
    normalizedUrl = normalizedUrl.replace(/\/$/, '');
    
    if (!normalizedUrl.includes('/api') && !normalizedUrl.includes('/oauth')) {
      normalizedUrl = `${normalizedUrl}/api`;
    }

    targetUrl = `${normalizedUrl}${targetPath}`;
    const authHeader = req.headers.authorization;

    console.log('Normalized URL:', normalizedUrl);
    console.log('Target path:', targetPath);
    console.log('Final target URL:', targetUrl);
    console.log('Has auth header:', !!authHeader);
    if (authHeader) {
      console.log('Auth header (first 20 chars):', authHeader.substring(0, 20) + '...');
    }

    const config = {
      method: req.method,
      url: targetUrl,
      headers: {
        'Accept': 'application/json',
      },
      timeout: 30000,
    };

    if (authHeader) {
      config.headers['Authorization'] = authHeader;
    }

    // Handle different request types
    if (req.method === 'GET') {
      // For GET, merge query params (excluding baseUrl)
      const queryParams = { ...req.query };
      delete queryParams.baseUrl;
      config.params = queryParams;
    } else if (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH') {
      // Handle raw binary uploads (application/octet-stream) - for write-block endpoint
      const contentType = req.headers['content-type'] || req.headers['Content-Type'] || '';
      if (contentType === 'application/octet-stream' || targetPath.includes('write-block')) {
        // For write-block, we need to send raw binary data
        // If body is already a Buffer (from express.raw), use it directly
        // Otherwise, try to convert it
        let binaryData = req.body;
        
        if (Buffer.isBuffer(binaryData)) {
          // Perfect - already a Buffer
          config.data = binaryData;
        } else if (typeof binaryData === 'object' && !Array.isArray(binaryData)) {
          // Body was parsed as JSON object (keys like '0', '1', '2'...)
          // Convert back to Buffer - keys are numeric indices, values are byte values
          const keys = Object.keys(binaryData).map(k => parseInt(k)).filter(k => !isNaN(k)).sort((a, b) => a - b);
          const values = keys.map(k => {
            const val = binaryData[k];
            // Handle both string and number values
            return typeof val === 'string' ? parseInt(val) : (typeof val === 'number' ? val : 0);
          });
          binaryData = Buffer.from(values);
          config.data = binaryData;
          console.log('Converted JSON-parsed body back to Buffer, size:', binaryData.length);
        } else if (Array.isArray(binaryData)) {
          // Body is an array of bytes
          config.data = Buffer.from(binaryData);
        } else {
          // Try to use as-is
          config.data = binaryData;
        }
        
        config.headers['Content-Type'] = 'application/octet-stream';
        
        // Forward X-File-Block header if present
        const xFileBlock = req.headers['x-file-block'] || req.headers['X-File-Block'];
        if (xFileBlock) {
          config.headers['X-File-Block'] = xFileBlock;
          console.log('X-File-Block header received:', xFileBlock);
          // Decode and log the block metadata for debugging
          try {
            const decoded = JSON.parse(Buffer.from(xFileBlock, 'base64').toString());
            console.log('X-File-Block metadata:', JSON.stringify(decoded, null, 2));
          } catch (e) {
            console.log('Could not decode X-File-Block header:', e.message);
          }
        } else {
          console.log('WARNING: X-File-Block header NOT FOUND in request');
        }
        
        console.log('Uploading binary block, size:', config.data?.length || 'unknown');
        console.log('X-File-Block header being sent:', config.headers['X-File-Block'] || 'NOT SET');
      }
      // Handle file uploads (multipart/form-data)
      else if (req.file || req.headers['content-type']?.includes('multipart/form-data')) {
        const FormData = (await import('form-data')).default;
        const formData = new FormData();
        
        // Add file if present
        if (req.file) {
          formData.append('file', req.file.buffer, {
            filename: req.file.originalname,
            contentType: req.file.mimetype,
          });
        }
        
        // Add other form fields (excluding baseUrl)
        if (req.body) {
          for (const [key, value] of Object.entries(req.body)) {
            if (key !== 'baseUrl' && key !== 'file') {
              formData.append(key, value);
            }
          }
        }
        
        config.data = formData;
        config.headers = {
          ...config.headers,
          ...formData.getHeaders(),
        };
      } else {
        // For JSON, extract baseUrl and send rest
        const bodyData = { ...req.body };
        delete bodyData.baseUrl;
        config.data = bodyData;
        config.headers['Content-Type'] = 'application/json';
        
        // Debug: log the body being sent for create-evidence, attach-file, and complete-file
        if (targetPath.includes('create-evidence')) {
          console.log('Create evidence body:', JSON.stringify(bodyData, null, 2));
        }
        if (targetPath.includes('attach-file')) {
          console.log('Attach file body:', JSON.stringify(bodyData, null, 2));
        }
        if (targetPath.includes('complete-file')) {
          console.log('Complete file body:', JSON.stringify(bodyData, null, 2));
        }
        if (targetPath.includes('complete-evidence')) {
          console.log('Complete evidence body:', JSON.stringify(bodyData, null, 2));
        }
      }
    }

    console.log('Making request to Evidence.com:', config.method, config.url);
    const response = await axios(config);
    console.log('Success:', response.status);
    
    // Log response data for user lookup endpoints to help debug
    if (targetPath.includes('/users')) {
      console.log('User lookup response:', {
        status: response.status,
        dataType: typeof response.data,
        isArray: Array.isArray(response.data),
        dataKeys: response.data ? Object.keys(response.data) : 'no data',
        dataLength: Array.isArray(response.data) ? response.data.length : 'not array',
        firstItem: Array.isArray(response.data) && response.data.length > 0 ? response.data[0] : 'no items',
        fullData: JSON.stringify(response.data).substring(0, 500), // First 500 chars
      });
    }
    
    res.json(response.data);
  } catch (error) {
    console.error('Proxy error:', error.message);
    console.error('Error details:', {
      status: error.response?.status,
      statusText: error.response?.statusText,
      data: error.response?.data,
      url: error.config?.url || targetUrl,
      targetUrl: targetUrl,
      requestBody: req.body ? JSON.stringify(req.body).substring(0, 500) : 'no body'
    });
    if (error.response) {
      // Include the target URL in the error response for debugging
      res.status(error.response.status).json({
        ...error.response.data,
        _debug: {
          targetUrl: targetUrl,
          evidenceApiError: true
        }
      });
    } else {
      res.status(500).json({ 
        error: error.message || 'Proxy request failed',
        _debug: {
          targetUrl: targetUrl
        }
      });
    }
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Proxy server running on http://localhost:${PORT}`);
  console.log(`   Frontend should connect to: http://localhost:${PORT}/api/proxy`);
});

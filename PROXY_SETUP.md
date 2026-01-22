# Proxy Server Setup

The Evidence.com API doesn't allow direct browser requests due to CORS restrictions. This project includes a proxy server to forward requests from the browser to the Evidence.com API.

## Quick Start

### Option 1: Run Both Servers Together (Recommended)

```bash
npm run dev:all
```

This starts both the proxy server (port 3001) and the frontend dev server (port 5174).

### Option 2: Run Servers Separately

**Terminal 1 - Start Proxy Server:**
```bash
npm run dev:proxy
```

**Terminal 2 - Start Frontend:**
```bash
npm run dev
```

## How It Works

1. **Proxy Server** (port 3001): Runs on `http://localhost:3001`
   - Receives requests from the browser
   - Forwards them to Evidence.com API
   - Returns responses to the browser
   - Avoids CORS issues

2. **Frontend** (port 5174): Your React app
   - Makes requests to the proxy server instead of directly to Evidence.com
   - Proxy server handles the actual API communication

## Troubleshooting

**Proxy server won't start?**
- Make sure port 3001 is not in use
- Check that all dependencies are installed: `npm install`

**Still getting CORS errors?**
- Make sure the proxy server is running on port 3001
- Check browser console for connection errors to `localhost:3001`
- Verify the proxy server console shows it's listening

**Connection refused?**
- Ensure the proxy server is running before testing connections
- Check that you're using `http://localhost:3001` (not https)

## Production Deployment

For production, you would:
1. Deploy the proxy server to a backend service (Node.js server)
2. Update the `proxyBaseUrl` in `src/services/api.ts` to point to your deployed proxy
3. Deploy the frontend separately

The proxy server handles authentication and all API requests securely.

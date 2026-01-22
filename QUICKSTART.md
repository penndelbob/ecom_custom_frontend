# Quick Start Guide

## Yes, this IS a web frontend! 🎉

This is a complete web application that runs in your browser. Here's how to get started:

## Step 1: Install and Run

```bash
# Install dependencies
npm install

# Start the development server
npm run dev
```

The app will start and you'll see a message like:
```
  VITE v5.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

## Step 2: Open in Your Browser

Open your web browser and go to: **http://localhost:5173**

You'll see a beautiful web interface with:
- A header saying "Evidence.com Frontend"
- An "API Configuration" panel at the top
- Three feature cards (Upload, Assign, Share) that appear after configuration

## Step 3: Add Your Credentials

1. **Click on "API Configuration"** at the top of the page (it's a collapsible panel)

2. **Fill in the form fields:**
   - **Evidence.com Instance URL**: 
     - If you access Evidence.com at `https://yourorg.evidence.com`, try `https://yourorg.evidence.com/api`
     - Or use `https://api.evidence.com` (check your API documentation)
     - Some instances use `https://api.yourorg.evidence.com`
   
   - **Client ID**: Your API client ID from Evidence.com
   - **Client Secret**: Your API client secret (password field - hidden)
   - **Partner ID**: Your partner ID from Evidence.com

3. **Click "Save Configuration"**

4. The panel will collapse and show a green "Configured" badge

## Step 4: Start Using the Features

Once configured, you'll see three cards:

1. **Upload Evidence** - Upload files with metadata
2. **Assign to Case** - Link evidence to cases
3. **Share Evidence** - Share with users/groups

## Where to Get Your Credentials

1. Log into your Evidence.com instance (the URL you normally use)
2. Go to **Admin → API Settings → API Access Clients**
3. Create a new API access client (or use existing)
4. Copy:
   - **Client ID**
   - **Client Secret** (⚠️ Only shown once - save it!)
   - **Partner ID**

## Finding Your Instance URL

- If you log in at: `https://myorg.evidence.com`
- Try API URL: `https://myorg.evidence.com/api` or `https://api.evidence.com`
- Check your Evidence.com API documentation for the exact endpoint

## Troubleshooting

**Can't connect?**
- Verify your instance URL is correct
- Check that your IP address is whitelisted in Evidence.com API settings
- Ensure your credentials are correct

**API errors?**
- Check the browser console (F12) for detailed error messages
- Verify you have the required API permissions
- The API endpoints in the code may need adjustment for your API version

## Your Credentials Are Stored Locally

Credentials are saved in your browser's localStorage (not sent anywhere except to Evidence.com API). They persist between sessions on the same browser/computer.

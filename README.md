# Evidence.com Frontend

A simple frontend application for interacting with the Evidence.com API from Axon. This application allows you to:

- **Upload Evidence**: Upload files to Evidence.com with metadata
- **Assign to Cases**: Assign uploaded evidence to existing cases
- **Share Evidence**: Share evidence with users or groups with different permission levels

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- Evidence.com API credentials (Client ID, Client Secret, Partner ID)

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Open your browser and navigate to the URL shown in the terminal (typically `http://localhost:5173`)

### Configuration

1. **Get API Credentials**:
   - Log into Evidence.com
   - Navigate to **Admin > API Settings > API Access Clients**
   - Create a new API access client
   - Copy the **Client ID**, **Secret**, and **Partner ID**
   - Note: The secret is only shown once, so save it securely

2. **Configure in the App**:
   - Click on the "API Configuration" panel
   - Enter your credentials:
     - Base URL: `https://api.evidence.com` (default)
     - Client ID: Your client ID
     - Client Secret: Your client secret
     - Partner ID: Your partner ID
   - Click "Save Configuration"

### Usage

#### Upload Evidence
1. Click "Select File" and choose a file to upload
2. Enter a name for the evidence (required)
3. Optionally add a description
4. Click "Upload Evidence"
5. Copy the returned Evidence ID for use in other features

#### Assign to Case
1. Enter the Evidence ID from a successful upload
2. Select a case from the dropdown (click refresh to reload cases)
3. Click "Assign to Case"

#### Share Evidence
1. Enter the Evidence ID
2. Enter user emails (comma-separated) and/or group names (comma-separated)
3. Select permission level (Read Only, Read & Write, or Admin)
4. Click "Share Evidence"

## API Endpoints

The application uses the following Evidence.com API endpoints (these may need to be adjusted based on your specific API version):

- `POST /oauth/token` - Authentication
- `POST /api/v1/evidence` - Upload evidence
- `GET /api/v1/cases` - List cases
- `POST /api/v1/evidence/{id}/assign` - Assign evidence to case
- `POST /api/v1/evidence/{id}/share` - Share evidence

**Note**: The actual API endpoints may vary depending on your Evidence.com API version. You may need to adjust the endpoints in `src/services/api.ts` to match your API documentation.

## Important Notes

- API credentials are stored in browser localStorage for convenience, but should be kept secure
- The authentication token is automatically managed and refreshed as needed
- Some API endpoints may require additional permissions in your API client configuration
- Rate limiting may apply - the app handles errors gracefully

## Building for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

## Troubleshooting

- **Authentication errors**: Verify your credentials are correct and that your IP address is whitelisted in Evidence.com
- **Upload failures**: Check file size limits and supported file types
- **Case list empty**: Ensure you have the correct permissions (`any.read` for cases)
- **API errors**: Check the browser console for detailed error messages and verify endpoint URLs match your API version

## License

This is a sample application for exploring the Evidence.com API capabilities.

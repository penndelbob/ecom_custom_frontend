#!/bin/bash

# Evidence.com API - Test create-evidence endpoint
# Replace these values with your actual credentials

BASE_URL="https://demo.evidence.com/api"
AGENCY_ID="2827B632-3C43-4D9F-92F1-38143DCE6C6C"
CLIENT_ID="1D04496D-A00E-4656-80E5-E431E2CF7736"
CLIENT_SECRET="YOUR_CLIENT_SECRET_HERE"

# Step 1: Get access token
echo "Step 1: Getting access token..."
TOKEN_RESPONSE=$(curl -s -X POST "${BASE_URL}/oauth2/token" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d "{
    \"grant_type\": \"client_credentials\",
    \"client_id\": \"${CLIENT_ID}\",
    \"client_secret\": \"${CLIENT_SECRET}\"
  }")

ACCESS_TOKEN=$(echo $TOKEN_RESPONSE | grep -o '"access_token":"[^"]*' | cut -d'"' -f4)

if [ -z "$ACCESS_TOKEN" ]; then
  echo "Error: Failed to get access token"
  echo "Response: $TOKEN_RESPONSE"
  exit 1
fi

echo "Access token obtained: ${ACCESS_TOKEN:0:20}..."
echo ""

# Step 2: Create evidence
echo "Step 2: Creating evidence..."
UNIQUE_KEY="evidence-$(date +%s)-test"
UPLOADED_BY="${CLIENT_ID}"

curl -v -X POST "${BASE_URL}/v2/ingestion/agency/${AGENCY_ID}/create-evidence" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -H "Authorization: Bearer ${ACCESS_TOKEN}" \
  -d "{
    \"metadata\": {
      \"name\": \"test.txt\"
    },
    \"ingestion\": {
      \"uniqueKey\": \"${UNIQUE_KEY}\",
      \"agencyId\": \"${AGENCY_ID}\"
    },
    \"uploadedBy\": \"${UPLOADED_BY}\"
  }"

echo ""
echo ""
echo "--- Alternative: Try with uploadedBy in metadata ---"
curl -v -X POST "${BASE_URL}/v2/ingestion/agency/${AGENCY_ID}/create-evidence" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -H "Authorization: Bearer ${ACCESS_TOKEN}" \
  -d "{
    \"metadata\": {
      \"name\": \"test.txt\",
      \"uploadedBy\": \"${UPLOADED_BY}\"
    },
    \"ingestion\": {
      \"uniqueKey\": \"evidence-$(date +%s)-test2\",
      \"agencyId\": \"${AGENCY_ID}\"
    }
  }"

echo ""
echo ""
echo "--- Alternative: Try with uploadedBy in ingestion ---"
curl -v -X POST "${BASE_URL}/v2/ingestion/agency/${AGENCY_ID}/create-evidence" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -H "Authorization: Bearer ${ACCESS_TOKEN}" \
  -d "{
    \"metadata\": {
      \"name\": \"test.txt\"
    },
    \"ingestion\": {
      \"uniqueKey\": \"evidence-$(date +%s)-test3\",
      \"agencyId\": \"${AGENCY_ID}\",
      \"uploadedBy\": \"${UPLOADED_BY}\"
    }
  }"

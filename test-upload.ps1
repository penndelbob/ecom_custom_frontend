# Evidence.com API - Test create-evidence endpoint (PowerShell)
# Replace these values with your actual credentials

$BASE_URL = "https://demo.evidence.com/api"
$AGENCY_ID = "2827B632-3C43-4D9F-92F1-38143DCE6C6C"
$CLIENT_ID = "1D04496D-A00E-4656-80E5-E431E2CF7736"
$CLIENT_SECRET = "YOUR_CLIENT_SECRET_HERE"

# Step 1: Get access token
Write-Host "Step 1: Getting access token..." -ForegroundColor Cyan
$tokenBody = @{
    grant_type = "client_credentials"
    client_id = $CLIENT_ID
    client_secret = $CLIENT_SECRET
} | ConvertTo-Json

$tokenResponse = Invoke-RestMethod -Uri "$BASE_URL/oauth2/token" `
    -Method POST `
    -ContentType "application/json" `
    -Headers @{ "Accept" = "application/json" } `
    -Body $tokenBody

$ACCESS_TOKEN = $tokenResponse.access_token
Write-Host "Access token obtained: $($ACCESS_TOKEN.Substring(0, 20))..." -ForegroundColor Green
Write-Host ""

# Step 2: Create evidence - Try 1: uploadedBy at root level
Write-Host "Step 2: Creating evidence (uploadedBy at root)..." -ForegroundColor Cyan
$uniqueKey = "evidence-$(Get-Date -Format 'yyyyMMddHHmmss')-test1"
$uploadedBy = $CLIENT_ID

$evidenceBody1 = @{
    metadata = @{
        name = "test.txt"
    }
    ingestion = @{
        uniqueKey = $uniqueKey
        agencyId = $AGENCY_ID
    }
    uploadedBy = $uploadedBy
} | ConvertTo-Json -Depth 10

try {
    $response1 = Invoke-RestMethod -Uri "$BASE_URL/v2/ingestion/agency/$AGENCY_ID/create-evidence" `
        -Method POST `
        -ContentType "application/json" `
        -Headers @{
            "Accept" = "application/json"
            "Authorization" = "Bearer $ACCESS_TOKEN"
        } `
        -Body $evidenceBody1
    Write-Host "SUCCESS!" -ForegroundColor Green
    $response1 | ConvertTo-Json -Depth 10
} catch {
    Write-Host "ERROR:" -ForegroundColor Red
    Write-Host $_.Exception.Message
    if ($_.ErrorDetails.Message) {
        Write-Host $_.ErrorDetails.Message
    }
}

Write-Host ""
Write-Host "--- Alternative: Try with uploadedBy in metadata ---" -ForegroundColor Yellow
$uniqueKey2 = "evidence-$(Get-Date -Format 'yyyyMMddHHmmss')-test2"
$evidenceBody2 = @{
    metadata = @{
        name = "test.txt"
        uploadedBy = $uploadedBy
    }
    ingestion = @{
        uniqueKey = $uniqueKey2
        agencyId = $AGENCY_ID
    }
} | ConvertTo-Json -Depth 10

try {
    $response2 = Invoke-RestMethod -Uri "$BASE_URL/v2/ingestion/agency/$AGENCY_ID/create-evidence" `
        -Method POST `
        -ContentType "application/json" `
        -Headers @{
            "Accept" = "application/json"
            "Authorization" = "Bearer $ACCESS_TOKEN"
        } `
        -Body $evidenceBody2
    Write-Host "SUCCESS!" -ForegroundColor Green
    $response2 | ConvertTo-Json -Depth 10
} catch {
    Write-Host "ERROR:" -ForegroundColor Red
    Write-Host $_.Exception.Message
    if ($_.ErrorDetails.Message) {
        Write-Host $_.ErrorDetails.Message
    }
}

Write-Host ""
Write-Host "--- Alternative: Try with uploadedBy in ingestion ---" -ForegroundColor Yellow
$uniqueKey3 = "evidence-$(Get-Date -Format 'yyyyMMddHHmmss')-test3"
$evidenceBody3 = @{
    metadata = @{
        name = "test.txt"
    }
    ingestion = @{
        uniqueKey = $uniqueKey3
        agencyId = $AGENCY_ID
        uploadedBy = $uploadedBy
    }
} | ConvertTo-Json -Depth 10

try {
    $response3 = Invoke-RestMethod -Uri "$BASE_URL/v2/ingestion/agency/$AGENCY_ID/create-evidence" `
        -Method POST `
        -ContentType "application/json" `
        -Headers @{
            "Accept" = "application/json"
            "Authorization" = "Bearer $ACCESS_TOKEN"
        } `
        -Body $evidenceBody3
    Write-Host "SUCCESS!" -ForegroundColor Green
    $response3 | ConvertTo-Json -Depth 10
} catch {
    Write-Host "ERROR:" -ForegroundColor Red
    Write-Host $_.Exception.Message
    if ($_.ErrorDetails.Message) {
        Write-Host $_.ErrorDetails.Message
    }
}

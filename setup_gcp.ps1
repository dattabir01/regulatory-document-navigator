# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
#  Regulatory Document Navigator — GCP Setup Script
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

param(
    [string]$ProjectId = "",
    [string]$Region    = "us-central1",
    [string]$Bucket    = "rdn-regulatory-docs"
)

if (-not $ProjectId) {
    $ProjectId = Read-Host "Enter your GCP Project ID"
}

Write-Host "`n🔧 Setting active project to: $ProjectId" -ForegroundColor Cyan
gcloud config set project $ProjectId

Write-Host "`n📦 Enabling required APIs..." -ForegroundColor Cyan
$apis = @(
    "aiplatform.googleapis.com",
    "documentai.googleapis.com",
    "storage.googleapis.com",
    "run.googleapis.com",
    "cloudbuild.googleapis.com",
    "secretmanager.googleapis.com"
)
foreach ($api in $apis) {
    Write-Host "  → $api"
    gcloud services enable $api --quiet
}

Write-Host "`n🪣 Creating Cloud Storage bucket: gs://$Bucket ..." -ForegroundColor Cyan
gsutil mb -p $ProjectId -l $Region "gs://$Bucket" 2>$null
gsutil versioning set on "gs://$Bucket"

Write-Host "`n🔐 Setting application default credentials..." -ForegroundColor Cyan
gcloud auth application-default login

Write-Host "`n✅  GCP setup complete!`n" -ForegroundColor Green
Write-Host "Next steps:"
Write-Host "  1. Copy .env.example → .env and fill in your values"
Write-Host "  2. Create a Document AI OCR processor in the Console"
Write-Host "  3. Run the backend:  cd backend && pip install -r requirements.txt && uvicorn main:app --reload"
Write-Host "  4. Run the frontend: cd frontend && npm install && npm run dev`n"

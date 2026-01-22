# GitHub Setup Instructions

## Prerequisites

1. **Install Git** (if not already installed):
   - Download from: https://git-scm.com/download/win
   - Or use: `winget install Git.Git` (if you have Windows Package Manager)
   - Restart your terminal/Cursor after installation

2. **Create GitHub Account** (if you don't have one):
   - Go to: https://github.com/signup

## Steps to Push to GitHub

### 1. Initialize Git Repository

```bash
git init
```

### 2. Add All Files

```bash
git add .
```

### 3. Create Initial Commit

```bash
git commit -m "Initial commit: Evidence.com custom frontend with user ID lookup"
```

### 4. Create Repository on GitHub

1. Go to https://github.com/new
2. Repository name: `ecom_custom_frontend`
3. Description: "Custom frontend for Evidence.com API with user ID lookup and proxy server"
4. Choose Public or Private
5. **DO NOT** initialize with README, .gitignore, or license (we already have these)
6. Click "Create repository"

### 5. Connect and Push

```bash
# Add GitHub remote (replace YOUR_USERNAME with your GitHub username)
git remote add origin https://github.com/YOUR_USERNAME/ecom_custom_frontend.git

# Rename branch to main
git branch -M main

# Push to GitHub
git push -u origin main
```

If prompted for credentials:
- Username: Your GitHub username
- Password: Use a **Personal Access Token** (not your GitHub password)
  - Create one at: https://github.com/settings/tokens
  - Select "repo" scope
  - Copy the token and use it as the password

### 6. Verify

Visit: `https://github.com/YOUR_USERNAME/ecom_custom_frontend` to see your code!

## Pulling into Another Cursor Instance

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/ecom_custom_frontend.git

# Navigate into project
cd ecom_custom_frontend

# Install dependencies
npm install

# Start development
npm run dev:all
```

## Future Updates

When you make changes:

```bash
git add .
git commit -m "Description of your changes"
git push
```

On another machine:

```bash
git pull
```

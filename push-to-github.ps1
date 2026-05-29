# Git commit & push script for datenight-israel
Set-Location "C:\Users\DvirCohen\Documents\dates2"

# Remove stale lock if exists
$lock = ".git\index.lock"
if (Test-Path $lock) {
    Remove-Item $lock -Force
    Write-Host "Removed stale index.lock" -ForegroundColor Yellow
}

# Configure git user
git config user.email "dvircohen987@gmail.com"
git config user.name "Dvir Cohen"

# Stage all changes
git add -A

# Show status
Write-Host "`nFiles to commit:" -ForegroundColor Cyan
git status --short

# Commit
git commit -m "Update screens, store, and scripts

- Refactor EventsScreen, MainFeedScreen, SavedPlansScreen
- Update aiPlans store
- Update icon generation and research scripts
- Update android gradlew.bat
- Update aggressive-web-research skill"

# Push
Write-Host "`nPushing to GitHub..." -ForegroundColor Cyan
git push origin main

Write-Host "`nDone! Project is live at: https://github.com/dvircohen99/datenight-israel" -ForegroundColor Green
Read-Host "`nPress Enter to close"

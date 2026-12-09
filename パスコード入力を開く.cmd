@echo off
setlocal
set "PORTFOLIO_SERVER=%~dp0serve.cjs"
powershell.exe -NoProfile -Command "$nodePath = (Get-Command node.exe -ErrorAction SilentlyContinue).Source; if (-not $nodePath) { $package = Get-AppxPackage -Name 'OpenAI.CodexPrimaryRuntime*' -ErrorAction SilentlyContinue | Select-Object -First 1; if ($package) { $nodePath = Join-Path $package.InstallLocation 'dependencies\node\bin\node.exe' } }; if (-not $nodePath -or -not (Test-Path -LiteralPath $nodePath -PathType Leaf)) { Write-Host 'Node.js was not found. Open this folder in the Codex terminal and run: node serve.cjs --open-browser'; exit 1 }; & $nodePath $env:PORTFOLIO_SERVER --open-browser; exit $LASTEXITCODE"
pause

$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot

if (-not (Get-Command node -ErrorAction SilentlyContinue) -or -not (Get-Command npm -ErrorAction SilentlyContinue)) {
  throw 'Для сборки нужен Node.js 22 или новее с npm.'
}

if (-not (Test-Path -LiteralPath (Join-Path $PSScriptRoot 'node_modules/electron-builder/cli.js'))) {
  Write-Host 'Устанавливаю зависимости проекта…'
  & npm ci
  if ($LASTEXITCODE -ne 0) { throw 'Не удалось установить зависимости.' }
}

Write-Host 'Собираю установщик Windows и переносную версию…'
& npm run dist
if ($LASTEXITCODE -ne 0) { throw 'Сборка не завершилась. Подробности указаны выше.' }

Write-Host "Готово: $((Join-Path $PSScriptRoot 'dist'))" -ForegroundColor Green

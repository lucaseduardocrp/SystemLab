# Installs (or repairs) the voice of SystemLab: speech to text (whisper.cpp) and text to speech (Kokoro
# and Smart Turn, in a Python of its own). Everything stays inside -Dir; to remove it, delete the folder.
# Every download is pinned to a version and, outside the package managers that verify their own, checked
# by SHA-256. Running it again skips what is already right. SYSTEMLAB_VOICE_CPU=1 ignores an NVIDIA card.
# Messages are in Portuguese without accents: Windows PowerShell 5.1 reads this file as ANSI.
param([Parameter(Mandatory)][string]$Dir, [switch]$Pause)
$ErrorActionPreference = 'Stop'

$WHISPER_URL = 'https://github.com/ggml-org/whisper.cpp/releases/download/b5907'
$WHISPER_MODELS = 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main'

# Programs write progress to the error stream: only their exit code says whether they failed.
function Invoke-Program($exe, $arguments) {
  $before = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
  try { & $exe @arguments } finally { $ErrorActionPreference = $before }
  if ($LASTEXITCODE -ne 0) { throw "falha em $(Split-Path -Leaf $exe) (codigo $LASTEXITCODE)" }
}

function Get-Verified($url, $target, $sha) {
  if ((Test-Path $target) -and (Get-FileHash $target -Algorithm SHA256).Hash -eq $sha) { return }
  $name = Split-Path -Leaf $target
  Write-Host "baixando $name"
  New-Item -ItemType Directory -Force (Split-Path -Parent $target) | Out-Null
  Invoke-Program curl.exe @('-L', '--fail', '--show-error', '--retry', '3', '--progress-bar', '-o', "$target.part", $url)
  $actual = (Get-FileHash "$target.part" -Algorithm SHA256).Hash.ToLower()
  if ($actual -ne $sha) { Remove-Item "$target.part"; throw "checksum diferente em $name ($actual)" }
  Move-Item "$target.part" $target -Force
}

function Install-Voice {
  if (-not [Environment]::Is64BitOperatingSystem) { throw 'e preciso Windows de 64 bits' }
  if (-not [IO.Path]::IsPathRooted($Dir)) { throw 'informe o caminho completo da pasta' }
  New-Item -ItemType Directory -Force $Dir | Out-Null
  $root = (Resolve-Path $Dir).Path.TrimEnd('\')
  $gpu = $env:SYSTEMLAB_VOICE_CPU -ne '1' -and [bool](Get-Command nvidia-smi.exe -ErrorAction SilentlyContinue)
  $free = (New-Object IO.DriveInfo ([IO.Path]::GetPathRoot($root))).AvailableFreeSpace / 1GB
  $needed = if (Test-Path "$root\installed.json") { 2 } elseif ($gpu) { 10 } else { 5 }
  if ($free -lt $needed) { throw "pouco espaco em disco: livres $([int]$free) GB, necessarios cerca de $needed GB" }

  New-Item -ItemType Directory -Force "$root\temp", "$root\logs" | Out-Null
  $env:TEMP = "$root\temp"; $env:TMP = "$root\temp"
  $env:UV_CACHE_DIR = "$root\uv-cache"; $env:UV_PYTHON_INSTALL_DIR = "$root\python"; $env:UV_PYTHON_PREFERENCE = 'only-managed'
  $env:UV_PYTHON_INSTALL_REGISTRY = '0'; $env:UV_PYTHON_INSTALL_BIN = '0'
  $env:HF_HOME = "$root\models\hf"; $env:HF_HUB_DISABLE_TELEMETRY = '1'; $env:HF_HUB_DISABLE_SYMLINKS_WARNING = '1'
  $env:TORCH_HOME = "$root\models\torch"; $env:PYTHONDONTWRITEBYTECODE = '1'; $env:PYTHONIOENCODING = 'utf-8'
  Remove-Item "$root\installed.json" -ErrorAction SilentlyContinue
  $dl = "$root\downloads"

  Write-Host '--- 1/3 voz para texto (Whisper)'
  if ($gpu) {
    $zip = 'whisper-bin-win-cuda-12.4.0-x64.zip'; $zipSha = '34f872ce724ca1ff0a4afca481853e5ee74250f8cb22153e499f953562846039'
    $model = 'ggml-large-v3-turbo-q5_0.bin'; $modelSha = '394221709cd5ad1f40c46e6031ca61bce88931e6e088c188294c6d5a55ffa7e2'
  } else {
    $zip = 'whisper-blas-bin-x64.zip'; $zipSha = '98a4691eb23a3a2afe91b0773bea5b2b4bcd5e7432a49e588724e84268711f11'
    $model = 'ggml-small.bin'; $modelSha = '1be3a9b2063867b937e64e2ec7483364a79917e157fa98c5d94b5c1fffea987b'
  }
  $program = if ($gpu) { "$root\whisper\gpu" } else { "$root\whisper\cpu" }
  if (-not (Get-ChildItem $program -Recurse -Filter whisper-server.exe -ErrorAction SilentlyContinue)) {
    Get-Verified "$WHISPER_URL/$zip" "$dl\$zip" $zipSha
    Expand-Archive "$dl\$zip" $program -Force
  }
  $server = (Get-ChildItem $program -Recurse -Filter whisper-server.exe | Select-Object -First 1).FullName
  Get-Verified "$WHISPER_MODELS/$model" "$root\whisper\models\$model" $modelSha

  Write-Host '--- 2/3 texto para voz (Kokoro) e fim de fala (Smart Turn)'
  $uv = "$root\uv\uv.exe"
  if (-not (Test-Path $uv)) {
    Get-Verified 'https://github.com/astral-sh/uv/releases/download/0.13.13/uv-x86_64-pc-windows-msvc.zip' "$dl\uv-x86_64-pc-windows-msvc.zip" 'b656d0fee47bfac6d2656743c74131b248aaadcfa7359fa0b0c05b07d8ed576a'
    Expand-Archive "$dl\uv-x86_64-pc-windows-msvc.zip" "$root\uv" -Force
  }
  $venv = "$root\env"; $py = "$venv\Scripts\python.exe"
  if (-not (Test-Path $py)) { Invoke-Program $uv @('venv', $venv, '--python', '3.12') }
  $variant = if ($gpu) { 'cu128' } else { 'cpu' }
  Invoke-Program $uv @('pip', 'install', '--python', $py, "torch==2.11.0+$variant", '--index-url', "https://download.pytorch.org/whl/$variant")
  # torch's own dependencies come from the pinned list too.
  Invoke-Program $uv @('pip', 'install', '--python', $py, '--no-deps', '-r', "$PSScriptRoot\requirements.txt")
  $english = 'en_core_web_sm-3.8.0-py3-none-any.whl'
  Get-Verified "https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/$english" "$dl\$english" '1932429db727d4bff3deed6b34cfc05df17794f4a52eeb26cf8928f7c1a0fb85'
  Invoke-Program $uv @('pip', 'install', '--python', $py, '--no-deps', "$dl\$english")

  Write-Host '--- 3/3 modelos de voz'
  Invoke-Program $py @("$PSScriptRoot\voice.py", '--download')

  Remove-Item $dl, "$root\temp", "$root\uv-cache" -Recurse -Force -ErrorAction SilentlyContinue
  # The app starts the services with what is written here.
  $manifest = @{ whisper = $server.Substring($root.Length + 1); model = "whisper\models\$model" } | ConvertTo-Json
  [IO.File]::WriteAllText("$root\installed.json", $manifest)
  Write-Host ''
  Write-Host "PRONTO. A voz esta em $root"
}

$code = 0
try { Install-Voice } catch { Write-Host "ERRO: $_" -ForegroundColor Red; $code = 1 }
if ($Pause -and $code -ne 0) { Read-Host 'Pressione Enter para fechar' | Out-Null }
exit $code

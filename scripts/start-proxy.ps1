# Start cursor-to-api proxy only (loads .env from cwd or ~/.cursor-to-api)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
Set-Location $root
node bin/cursor-to-api.mjs proxy

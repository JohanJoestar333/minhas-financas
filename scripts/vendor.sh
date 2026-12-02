#!/bin/sh
# Baixa as bibliotecas (versões fixas) para dentro do projeto, para o app não depender de CDN.
# Rode uma vez antes do primeiro push:  sh scripts/vendor.sh
set -e
cd "$(dirname "$0")/.."
mkdir -p vendor
CDN=https://cdnjs.cloudflare.com/ajax/libs
curl -fsSL "$CDN/Chart.js/4.4.1/chart.umd.min.js"   -o vendor/chart.umd.min.js
curl -fsSL "$CDN/pdf.js/3.11.174/pdf.min.js"        -o vendor/pdf.min.js
curl -fsSL "$CDN/pdf.js/3.11.174/pdf.worker.min.js" -o vendor/pdf.worker.min.js
echo "Bibliotecas salvas em vendor/:"
shasum -a 256 vendor/*.js 2>/dev/null || sha256sum vendor/*.js

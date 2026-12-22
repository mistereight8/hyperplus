#!/bin/bash
# Hyper+ Tools: stessi risultati sul Mac (motore Swift) e sul telefono (motore JavaScript dell'app Connect).
# Uso su Mac:  ./tools/hypertools-golden.sh   (servono Xcode o i Command Line Tools e Node.js)
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p build
node tools/hypertools-golden.mjs cases build/golden-cases.json
xcrun swiftc -O -swift-version 5 \
  Sources/HyperToolsMath.swift Sources/HyperToolsCatalog.swift Sources/HyperToolsCatalogB.swift Sources/HyperToolsCatalogC.swift Sources/HyperToolsCatalogD.swift Sources/HyperToolsCatalogE.swift Sources/Calcoli.swift \
  Tests/HyperTools/Golden/main.swift -o build/hypertools-golden
build/hypertools-golden build/golden-cases.json build/golden-swift.json
node tools/hypertools-golden.mjs check build/golden-cases.json build/golden-swift.json

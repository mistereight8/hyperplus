#!/bin/bash
# Test del motore di Hyper+ Tools: si compilano solo i file senza interfaccia (Foundation) più i test.
# Uso su Mac:  ./tools/hypertools-test.sh   (serve Xcode o i Command Line Tools)
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p build
xcrun swiftc -O -swift-version 5 \
  Sources/HyperToolsMath.swift Sources/HyperToolsCatalog.swift Sources/HyperToolsCatalogB.swift Sources/HyperToolsCatalogC.swift Sources/HyperToolsCatalogD.swift Sources/HyperToolsCatalogE.swift Sources/Calcoli.swift \
  Tests/HyperTools/main.swift -o build/hypertools-test
build/hypertools-test

#!/bin/bash
# Compila Hyper+.app (Intel + Apple Silicon) compatibile da macOS 10.14 Mojave.
# Richiede Xcode 26 o precedente: Xcode 27 non accetta più target sotto macOS 12.
set -euo pipefail
cd "$(dirname "$0")"

APP=Hyperplus          # nome dell'eseguibile
BUNDLE="Hyper+"        # nome dell'app nel Finder
OUT=build
rm -rf "$OUT"
mkdir -p "$OUT"

SDK=$(xcrun --sdk macosx --show-sdk-path)
SRC=(Sources/*.swift)
# HPTry.m: intercetta le eccezioni di sistema che Swift non vede
xcrun clang -c -O2 -fobjc-arc -isysroot "$SDK" -target x86_64-apple-macos10.14 Sources/HPTry.m -o "$OUT/HPTry-x86_64.o"
xcrun clang -c -O2 -fobjc-arc -isysroot "$SDK" -target arm64-apple-macos11.0 Sources/HPTry.m -o "$OUT/HPTry-arm64.o"

echo "== Xcode in uso =="
xcodebuild -version || true

echo "== Compilo Intel (x86_64, macOS 10.14) =="
xcrun swiftc -O -swift-version 5 -sdk "$SDK" -target x86_64-apple-macos10.14 \
  -import-objc-header Sources/HPTry.h -o "$OUT/$APP-x86_64" "${SRC[@]}" "$OUT/HPTry-x86_64.o"

echo "== Compilo Apple Silicon (arm64, macOS 11) =="
xcrun swiftc -O -swift-version 5 -sdk "$SDK" -target arm64-apple-macos11.0 \
  -import-objc-header Sources/HPTry.h -o "$OUT/$APP-arm64" "${SRC[@]}" "$OUT/HPTry-arm64.o"

APPDIR="$OUT/$BUNDLE.app"
mkdir -p "$APPDIR/Contents/MacOS" "$APPDIR/Contents/Resources"
lipo -create -output "$APPDIR/Contents/MacOS/$APP" "$OUT/$APP-x86_64" "$OUT/$APP-arm64"
cp Resources/Info.plist "$APPDIR/Contents/Info.plist"
# numero di versione = numero della compilazione su GitHub (la release v1.0.N)
BUILD_N="${GITHUB_RUN_NUMBER:-0}"
plutil -replace CFBundleVersion -string "$BUILD_N" "$APPDIR/Contents/Info.plist"
plutil -replace CFBundleShortVersionString -string "3.0.$BUILD_N" "$APPDIR/Contents/Info.plist"

# Logo dello studio (facoltativo): Logo.png/.pdf e Logo-dark.png/.pdf
shopt -s nullglob
for f in Resources/Logo-*.png Resources/Logo-*.pdf; do
  cp "$f" "$APPDIR/Contents/Resources/"
done
shopt -u nullglob
# Easter egg: il gioco "Cantiere"
cp Resources/cantiere.html "$APPDIR/Contents/Resources/"
# Nutria Fight Club: pagina ospite di Hyper+ e file del gioco (cartella intera)
if [ -d Resources/nfc ]; then rm -rf "$APPDIR/Contents/Resources/nfc"; cp -R Resources/nfc "$APPDIR/Contents/Resources/nfc"; fi

if [ -f Resources/AppIcon.png ]; then
  ICONSET="$OUT/AppIcon.iconset"
  mkdir -p "$ICONSET"
  for s in 16 32 128 256 512; do
    sips -z $s $s Resources/AppIcon.png --out "$ICONSET/icon_${s}x${s}.png" >/dev/null
    sips -z $((s*2)) $((s*2)) Resources/AppIcon.png --out "$ICONSET/icon_${s}x${s}@2x.png" >/dev/null
  done
  iconutil -c icns "$ICONSET" -o "$APPDIR/Contents/Resources/AppIcon.icns"
fi

# Firma. Con il certificato dello studio (HP_SIGN_ID, impostato dalla compilazione su GitHub) l'identità resta
# la stessa a ogni versione e macOS ricorda i permessi dati a Hyper+ (Accessibilità per la disposizione delle
# finestre). Senza certificato: firma "ad hoc", necessaria su Apple Silicon, ma i permessi vanno ridati a ogni
# aggiornamento.
if [ -n "${HP_SIGN_ID:-}" ]; then
  codesign --force --deep --timestamp=none --sign "$HP_SIGN_ID" ${HP_SIGN_KC:+--keychain "$HP_SIGN_KC"} "$APPDIR"
  # requisito designato legato al certificato (per un autofirmato: "certificate root"), non al singolo binario
  codesign -d -r- "$APPDIR" 2>&1 | grep -Eq "certificate (root|leaf)" || { codesign -d -r- "$APPDIR"; echo "Firma con certificato non riuscita"; exit 1; }
  echo "Firmato con il certificato dello studio"
else
  codesign --force --deep --sign - "$APPDIR"
  echo "Firma ad hoc (nessun certificato configurato)"
fi
codesign --verify --verbose "$APPDIR"
codesign -d -r- "$APPDIR" 2>&1 | grep -i "designated" || true

lipo -info "$APPDIR/Contents/MacOS/$APP"
(cd "$OUT" && ditto -c -k --keepParent "$BUNDLE.app" "$APP.zip")
echo "OK: $OUT/$APP.zip"

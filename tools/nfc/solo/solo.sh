#!/bin/bash
# Nutria Fight Club da solo, per i Mac che non reggono Hyper+ (da macOS 10.12): app e immagine disco da installare.
#   tools/nfc/solo/solo.sh   ->  build/solo/Nutria-Fight-Club.dmg
set -euo pipefail
cd "$(dirname "$0")/../../.."
Q=tools/nfc/solo; OUT=build/solo; APP="$OUT/disco/Nutria Fight Club.app"; R="$APP/Contents/Resources"
rm -rf "$OUT"; mkdir -p "$APP/Contents/MacOS" "$R"
SDK=$(xcrun --sdk macosx --show-sdk-path)
O=(-O2 -fobjc-arc -Wall -isysroot "$SDK" -framework Cocoa -framework WebKit $Q/guscio.m)
xcrun clang -arch x86_64 -mmacosx-version-min=10.12 -o "$OUT/x" "${O[@]}"
xcrun clang -arch arm64 -mmacosx-version-min=11.0 -o "$OUT/a" "${O[@]}"
lipo -create -output "$APP/Contents/MacOS/NutriaFightClub" "$OUT/x" "$OUT/a"
cp $Q/Info.plist "$APP/Contents/Info.plist"
plutil -replace CFBundleVersion -string "${GITHUB_RUN_NUMBER:-1}" "$APP/Contents/Info.plist"
cp -R Resources/nfc "$R/nfc"; rm -f "$R/nfc/hyper-invito.html" "$R/nfc/hyper-rifiuto.html" "$R/nfc/hyper-pixel.js" "$R"/nfc/demo/rifiuto*
cp $Q/copertina.jpg $Q/Sile.mp4 "$R/nfc/demo/"          # qui la firma e' Hyper Studios
cp $Q/solo.js "$R/"; python3 $Q/elenco.py "$R/nfc" > "$R/solo-elenco.js"
I="$OUT/i.iconset"; mkdir -p "$I"
for s in 16 32 128 256 512; do
  sips -s format png -z $s $s $Q/icona.png --out "$I/icon_${s}x${s}.png" >/dev/null
  sips -s format png -z $((s*2)) $((s*2)) $Q/icona.png --out "$I/icon_${s}x${s}@2x.png" >/dev/null
done
iconutil -c icns "$I" -o "$R/Icona.icns"
codesign --force --deep --sign - "$APP"; codesign --verify --verbose "$APP"
# il minimo dichiarato dentro il programma, e solo librerie di sistema che c'erano gia' su Sierra
otool -arch x86_64 -l "$APP/Contents/MacOS/NutriaFightClub" | grep -A3 "LC_VERSION_MIN_MACOSX\|LC_BUILD_VERSION" | head -8
otool -arch x86_64 -L "$APP/Contents/MacOS/NutriaFightClub"
nm -arch x86_64 -u "$APP/Contents/MacOS/NutriaFightClub"
otool -arch x86_64 -l "$APP/Contents/MacOS/NutriaFightClub" | grep -A3 LC_VERSION_MIN_MACOSX | grep -q "version 10.12" || { echo "minimo sbagliato"; exit 1; }
otool -arch x86_64 -l "$APP/Contents/MacOS/NutriaFightClub" | grep -q CHAINED_FIXUPS && { echo "formato troppo nuovo per Sierra"; exit 1; }
ln -s /Applications "$OUT/disco/Applicazioni"
# HFS+: i dischi APFS su Sierra non si aprono
hdiutil create -volname "Nutria Fight Club" -srcfolder "$OUT/disco" -fs HFS+ -format UDZO -ov "$OUT/Nutria-Fight-Club.dmg" >/dev/null
ls -la "$OUT/Nutria-Fight-Club.dmg"

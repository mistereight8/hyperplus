import Cocoa
import Vision
import CoreImage

/// Foto personali: ritaglio automatico sul volto, regolazione a mano, versione "cianografia" per il gioco.
enum Photo {
    static func cgImage(_ image: NSImage) -> CGImage? {
        guard let tiff = image.tiffRepresentation, let rep = NSBitmapImageRep(data: tiff) else { return nil }
        return rep.cgImage
    }

    /// Quadrato attorno al volto più grande (coordinate in pixel, origine in alto a sinistra), con margine per capelli e mento.
    static func faceSquare(_ cg: CGImage) -> CGRect? {
        let req = VNDetectFaceRectanglesRequest()
        let handler = VNImageRequestHandler(cgImage: cg, options: [:])
        do { try handler.perform([req]) } catch { return nil }
        let faces = (req.results ?? []).compactMap { $0 as? VNFaceObservation }
        guard let f = faces.max(by: { $0.boundingBox.width * $0.boundingBox.height < $1.boundingBox.width * $1.boundingBox.height })
        else { return nil }
        let W = CGFloat(cg.width), H = CGFloat(cg.height)
        let bb = f.boundingBox                       // normalizzato, origine in basso a sinistra
        let fw = bb.width * W, fh = bb.height * H
        let cx = bb.midX * W
        let cy = (1 - bb.midY) * H - fh * 0.12       // un po' più in alto: entrano i capelli
        let side = min(max(fw, fh) * 1.9, W, H)
        let x = max(0, min(cx - side / 2, W - side))
        let y = max(0, min(cy - side / 2, H - side))
        return CGRect(x: x, y: y, width: side, height: side)
    }

    static func centerSquare(_ cg: CGImage) -> CGRect {
        let W = CGFloat(cg.width), H = CGFloat(cg.height), side = min(W, H)
        return CGRect(x: (W - side) / 2, y: (H - side) / 2, width: side, height: side)
    }

    /// Ritaglia (pixel, origine in alto a sinistra) e riduce a un JPEG quadrato.
    static func jpeg(_ cg: CGImage, crop: CGRect, size: Int = 160) -> Data? {
        guard let c = cg.cropping(to: crop.integral),
              let out = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: size, pixelsHigh: size, bitsPerSample: 8,
                                         samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
                                         colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0) else { return nil }
        NSGraphicsContext.saveGraphicsState()
        NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: out)
        NSGraphicsContext.current?.imageInterpolation = .high
        NSColor.white.setFill()
        NSBezierPath.fill(NSRect(x: 0, y: 0, width: size, height: size))
        NSImage(cgImage: c, size: NSSize(width: c.width, height: c.height))
            .draw(in: NSRect(x: 0, y: 0, width: size, height: size))
        NSGraphicsContext.restoreGraphicsState()
        return out.representation(using: .jpeg, properties: [.compressionFactor: 0.85])
    }

    /// Copia ridotta dell'originale (lato lungo max 1400 px), per poter rifare il ritaglio.
    static func reducedOriginal(_ image: NSImage) -> Data? {
        guard let cg = cgImage(image) else { return nil }
        let W = CGFloat(cg.width), H = CGFloat(cg.height)
        let k = min(1, 1400 / max(W, H))
        let w = Int(W * k), h = Int(H * k)
        guard w > 0, h > 0, let out = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: w, pixelsHigh: h, bitsPerSample: 8,
                                                        samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
                                                        colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0) else { return nil }
        NSGraphicsContext.saveGraphicsState()
        NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: out)
        NSGraphicsContext.current?.imageInterpolation = .high
        NSImage(cgImage: cg, size: NSSize(width: W, height: H)).draw(in: NSRect(x: 0, y: 0, width: w, height: h))
        NSGraphicsContext.restoreGraphicsState()
        return out.representation(using: .jpeg, properties: [.compressionFactor: 0.88])
    }

    /// Volto in bianco su blu ad alto contrasto, per stare bene nella grafica del gioco.
    static func blueprint(_ img: NSImage) -> NSImage? {
        guard let tiff = img.tiffRepresentation, let ci = CIImage(data: tiff) else { return nil }
        let mono = ci.applyingFilter("CIColorControls", parameters: [
            kCIInputSaturationKey: 0, kCIInputContrastKey: 1.7, kCIInputBrightnessKey: 0.06])
        let tinted = mono.applyingFilter("CIFalseColor", parameters: [
            "inputColor0": CIColor(red: 0.07, green: 0.20, blue: 0.40),
            "inputColor1": CIColor(red: 1, green: 1, blue: 1)])
        let rep = NSCIImageRep(ciImage: tinted)
        let out = NSImage(size: rep.size)
        out.addRepresentation(rep)
        return out
    }
}

/// Riquadro trascinabile sulla foto, per regolare l'inquadratura a mano.
final class CropView: NSView {
    private let image: NSImage
    private var imgRect = NSRect.zero
    private(set) var crop = NSRect.zero
    private var dragStart: NSPoint?
    private var cropStart = NSRect.zero

    /// initial: quadrato in pixel con origine in alto a sinistra (come Photo.faceSquare)
    init(image: NSImage, pixelSize: NSSize, initial: CGRect, frame: NSRect) {
        self.image = image
        super.init(frame: frame)
        let k = min(frame.width / pixelSize.width, frame.height / pixelSize.height)
        let w = pixelSize.width * k, h = pixelSize.height * k
        imgRect = NSRect(x: (frame.width - w) / 2, y: (frame.height - h) / 2, width: w, height: h)
        crop = NSRect(x: imgRect.minX + initial.minX * k,
                      y: imgRect.maxY - (initial.minY + initial.height) * k,
                      width: initial.width * k, height: initial.height * k)
        clamp()
    }

    required init?(coder: NSCoder) {
        fatalError("init(coder:) non usato")
    }

    override func draw(_ dirtyRect: NSRect) {
        NSColor.black.setFill()
        NSBezierPath.fill(bounds)
        image.draw(in: imgRect)
        let shade = NSBezierPath(rect: bounds)
        shade.append(NSBezierPath(rect: crop))
        shade.windingRule = .evenOdd
        NSColor(white: 0, alpha: 0.5).setFill()
        shade.fill()
        NSColor.white.setStroke()
        let p = NSBezierPath(rect: crop.insetBy(dx: 0.5, dy: 0.5))
        p.lineWidth = 1.5
        p.stroke()
    }

    override func mouseDown(with event: NSEvent) {
        dragStart = convert(event.locationInWindow, from: nil)
        cropStart = crop
    }

    override func mouseDragged(with event: NSEvent) {
        guard let s = dragStart else { return }
        let p = convert(event.locationInWindow, from: nil)
        crop.origin = NSPoint(x: cropStart.minX + p.x - s.x, y: cropStart.minY + p.y - s.y)
        clamp()
        needsDisplay = true
    }

    override func scrollWheel(with event: NSEvent) {
        setSide(crop.width * (1 - event.scrollingDeltaY * 0.01))
    }

    @objc func sliderChanged(_ sender: NSSlider) {
        setSide(min(imgRect.width, imgRect.height) * CGFloat(sender.doubleValue))
    }

    var sideFraction: Double { return Double(crop.width / min(imgRect.width, imgRect.height)) }

    private func setSide(_ s: CGFloat) {
        let side = max(30, min(s, imgRect.width, imgRect.height))
        let c = NSPoint(x: crop.midX, y: crop.midY)
        crop = NSRect(x: c.x - side / 2, y: c.y - side / 2, width: side, height: side)
        clamp()
        needsDisplay = true
    }

    private func clamp() {
        let side = min(crop.width, imgRect.width, imgRect.height)
        crop.size = NSSize(width: side, height: side)
        crop.origin.x = max(imgRect.minX, min(crop.minX, imgRect.maxX - side))
        crop.origin.y = max(imgRect.minY, min(crop.minY, imgRect.maxY - side))
    }

    /// Ritaglio in pixel dell'immagine, origine in alto a sinistra.
    func pixelCrop(pixelSize: NSSize) -> CGRect {
        let k = pixelSize.width / imgRect.width
        return CGRect(x: (crop.minX - imgRect.minX) * k,
                      y: (imgRect.maxY - crop.maxY) * k,
                      width: crop.width * k, height: crop.height * k)
    }
}

// STKRS' marks.
//   Menu bar: a template picture (it follows the menu bar's light or dark text): a full dot and a list's half dot side
//   by side. A small dot appears above them when sync has trouble, so the state never rests on colour.
//   App icon (the same drawing as ui/icon.svg): the seven shelf rings in the wall's 2-3-2 cluster, each filled flat to the
//   wave (30/45/60/75/60/45/30%), on paper with no edge (Starky's pick, 2026-12-12; replaced icon D's three dots).
import AppKit

enum Glyph {
    static let paper = NSColor(srgbRed: 0.980, green: 0.980, blue: 0.969, alpha: 1)

    // A circle of radius r around (x, y), in a box whose units run 0 to 64 with y going down (as in the SVG).
    static func circle(_ box: NSRect, _ x: CGFloat, _ y: CGFloat, _ r: CGFloat) -> NSBezierPath {
        let u = box.width / 64
        return NSBezierPath(ovalIn: NSRect(x: box.minX + (x - r) * u, y: box.minY + (64 - y - r) * u, width: 2 * r * u, height: 2 * r * u))
    }

    // The left half of a circle (a list's filled half).
    static func leftHalf(_ box: NSRect, _ x: CGFloat, _ y: CGFloat, _ r: CGFloat) -> NSBezierPath {
        let u = box.width / 64
        let path = NSBezierPath()
        let centre = NSPoint(x: box.minX + x * u, y: box.minY + (64 - y) * u)
        path.appendArc(withCenter: centre, radius: r * u, startAngle: 90, endAngle: 270)
        path.close()
        return path
    }

    // A list's dot: the thin ring and the filled left half. width: the ring's line in 64-box units.
    static func halfDot(_ box: NSRect, _ x: CGFloat, _ y: CGFloat, _ r: CGFloat, width: CGFloat) {
        let ring = circle(box, x, y, r - width / 2)
        ring.lineWidth = width * box.width / 64
        ring.stroke()
        leftHalf(box, x, y, r).fill()
    }

    static func menuBar(trouble: Bool) -> NSImage {
        let image = NSImage(size: NSSize(width: 22, height: 18), flipped: false) { rect in
            NSColor.black.setFill()
            NSColor.black.setStroke()
            let box = NSRect(x: 0, y: (rect.height - 22) / 2, width: 22, height: 22)
            circle(box, 17, 34, 14).fill()
            halfDot(box, 47, 34, 14, width: 5.5)
            if trouble {
                NSBezierPath(ovalIn: NSRect(x: rect.maxX - 4, y: rect.maxY - 4, width: 4, height: 4)).fill()
            }
            return true
        }
        image.isTemplate = true
        return image
    }

    // The seven shelf rings of the app icon, in the 64 box (y down, as in the SVG): colour, centre, fill.
    struct Ring { let color: NSColor; let x: CGFloat; let y: CGFloat; let fill: CGFloat }
    static let ringSize: CGFloat = 16.4
    static let ringLine: CGFloat = 1.25
    static let rings: [Ring] = {
        let hex: [UInt32] = [0xA1062A, 0xFF8A3D, 0x6B3FD9, 0x13803F, 0x313D45, 0xF6CF3A, 0x57BDA2]
        let wave: [CGFloat] = [0.3, 0.45, 0.6, 0.75, 0.6, 0.45, 0.3]
        let size = Glyph.ringSize
        let step: CGFloat = size + 1.0
        let rowDrop: CGFloat = step * CGFloat(3).squareRoot() / 2
        let top: CGFloat = (64 - size - 2 * rowDrop) / 2 + size / 2
        var centres: [(CGFloat, CGFloat)] = []
        for (row, count) in [2, 3, 2].enumerated() {
            for i in 0..<count { centres.append((32 + (CGFloat(i) - CGFloat(count - 1) / 2) * step, top + CGFloat(row) * rowDrop)) }
        }
        return (0..<7).map { (i: Int) -> Ring in
            let c = hex[i]
            let color = NSColor(srgbRed: CGFloat((c >> 16) & 0xFF) / 255, green: CGFloat((c >> 8) & 0xFF) / 255, blue: CGFloat(c & 0xFF) / 255, alpha: 1)
            return Ring(color: color, x: centres[i].0, y: centres[i].1, fill: wave[i])
        }
    }()

    // The app icon at one size: ui/icon.svg drawn natively.
    static func icon(_ side: CGFloat) -> NSImage {
        NSImage(size: NSSize(width: side, height: side), flipped: false) { rect in
            let tile = rect.insetBy(dx: side * 0.09, dy: side * 0.09)
            let u = tile.width / 64
            paper.setFill()
            NSBezierPath(roundedRect: tile, xRadius: 14 * u, yRadius: 14 * u).fill()
            let r = ringSize / 2
            for ring in rings {
                ring.color.setFill(); ring.color.setStroke()
                // The flat fill: the whole dot, clipped to below its level line.
                let level = ring.y + r - ringSize * ring.fill
                NSGraphicsContext.saveGraphicsState()
                NSBezierPath(rect: NSRect(x: tile.minX, y: tile.minY, width: tile.width, height: (64 - level) * u)).addClip()
                circle(tile, ring.x, ring.y, r).fill()
                NSGraphicsContext.restoreGraphicsState()
                let edge = circle(tile, ring.x, ring.y, r - ringLine / 2)
                edge.lineWidth = ringLine * u
                edge.stroke()
            }
            return true
        }
    }

    // Writes an iconset folder for iconutil (Setup.command runs the app with --make-icon <folder>).
    static func writeIconset(to folder: String) {
        try? FileManager.default.createDirectory(atPath: folder, withIntermediateDirectories: true)
        for (name, side) in [("16x16", 16), ("16x16@2x", 32), ("32x32", 32), ("32x32@2x", 64), ("128x128", 128), ("128x128@2x", 256),
                             ("256x256", 256), ("256x256@2x", 512), ("512x512", 512), ("512x512@2x", 1024)] {
            let image = icon(CGFloat(side))
            guard let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: side, pixelsHigh: side, bitsPerSample: 8, samplesPerPixel: 4,
                                             hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0) else { continue }
            NSGraphicsContext.saveGraphicsState()
            NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
            image.draw(in: NSRect(x: 0, y: 0, width: side, height: side))
            NSGraphicsContext.restoreGraphicsState()
            try? rep.representation(using: .png, properties: [:])?.write(to: URL(fileURLWithPath: "\(folder)/icon_\(name).png"))
        }
    }
}

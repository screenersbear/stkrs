// STKRS' mark in Dots (the same drawing as ui/icon.svg): three overlapping dots on paper, printed over each other like
// inks (multiply), the middle one cut like a list (a thin ring with its left half filled).
//   Menu bar: a template picture (it follows the menu bar's light or dark text): a full dot and a list's half dot side
//   by side. A small dot appears above them when sync has trouble, so the state never rests on colour.
//   App icon: the three dots (paper, ink, violet) on the jot bar's green (icon D, Starky 2026-12-06).
import AppKit

enum Glyph {
    static let paper = NSColor(srgbRed: 0.980, green: 0.980, blue: 0.969, alpha: 1)
    static let chartreuse = NSColor(srgbRed: 0.886, green: 0.902, blue: 0.0, alpha: 1)   // #E2E600, the jot bar
    static let ink = NSColor(srgbRed: 0.192, green: 0.239, blue: 0.271, alpha: 1)        // #313D45
    static let violet = NSColor(srgbRed: 0.420, green: 0.247, blue: 0.851, alpha: 1)     // #6B3FD9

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

    // The app icon at one size: ui/icon.svg drawn natively.
    static func icon(_ side: CGFloat) -> NSImage {
        NSImage(size: NSSize(width: side, height: side), flipped: false) { rect in
            let tile = rect.insetBy(dx: side * 0.09, dy: side * 0.09)
            let u = tile.width / 64
            // The jot bar's green, no edge; the dots print over each other (not over the green), as the SVG's isolated group.
            let ground = NSBezierPath(roundedRect: tile, xRadius: 14 * u, yRadius: 14 * u)
            chartreuse.setFill(); ground.fill()
            let cg = NSGraphicsContext.current?.cgContext
            cg?.beginTransparencyLayer(auxiliaryInfo: nil)
            cg?.setBlendMode(.multiply)
            paper.setFill(); circle(tile, 21, 27, 13).fill()
            ink.setFill(); ink.setStroke(); halfDot(tile, 34, 38, 13, width: 3.1)
            violet.setFill(); circle(tile, 44, 25, 13).fill()
            cg?.setBlendMode(.normal)
            cg?.endTransparencyLayer()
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

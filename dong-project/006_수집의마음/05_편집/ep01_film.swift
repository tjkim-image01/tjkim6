import AppKit
import CoreText
import ImageIO

typealias F = CGFloat
typealias R = CGRect

let W = 720, H = 1280
let FPS = 24
let TOTAL_SEC: F = 54.0
let TOTAL_FRAMES = Int(TOTAL_SEC * F(FPS)) // 1296 frames
let full = R(x: 0, y: 0, width: F(W), height: F(H))

let ctx = CGContext(
    data: nil,
    width: W,
    height: H,
    bitsPerComponent: 8,
    bytesPerRow: W * 4,
    space: CGColorSpace(name: CGColorSpace.sRGB)!,
    bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
)!
ctx.translateBy(x: 0, y: F(H))
ctx.scaleBy(x: 1, y: -1)
ctx.interpolationQuality = .high
NSGraphicsContext.current = NSGraphicsContext(cgContext: ctx, flipped: true)

CTFontManagerRegisterFontsForURL(URL(fileURLWithPath: "../003/05_모션/brush.ttf") as CFURL, .process, nil)

func col(_ v: Int, _ alpha: F = 1) -> NSColor {
    NSColor(
        srgbRed: F((v >> 16) & 255) / 255,
        green: F((v >> 8) & 255) / 255,
        blue: F(v & 255) / 255,
        alpha: alpha
    )
}

let cream = col(0xfff7e7)
let gold  = col(0xffdf9e)
let ink   = col(0x08111b)
let amber = col(0xffd28a)

let brush = "NanumBrush"
let serif = "AppleMyungjo"
let sans  = "AppleSDGothicNeo-SemiBold"
let bold  = "AppleSDGothicNeo-Bold"
let roman = "Baskerville-Italic"

func minmax(_ x: F) -> F { min(1, max(0, x)) }
func ease(_ x: F) -> F { let a = minmax(x); return a * a * (3 - 2 * a) }
func rect(_ r: R, _ color: NSColor) { ctx.setFillColor(color.cgColor); ctx.fill(r) }
func gradient(_ r: R, _ start: NSColor, _ end: NSColor) {
    NSGradient(starting: start, ending: end)!.draw(in: r, angle: 90)
}

func text(_ str: String, _ x: F, _ y: F, _ size: F, _ font: String, _ color: NSColor, _ maxw: F = 620, _ kern: F = 0, _ shadow: Bool = true) {
    var a: [NSAttributedString.Key: Any] = [.foregroundColor: color, .kern: kern]
    var z = size
    repeat {
        a[.font] = NSFont(name: font, size: z) ?? NSFont.systemFont(ofSize: z)
        z -= 1
    } while (str as NSString).size(withAttributes: a).width > maxw && z > 10
    let w = (str as NSString).size(withAttributes: a).width
    ctx.saveGState()
    if shadow {
        ctx.setShadow(offset: CGSize(width: 0, height: -2), blur: 10, color: col(0, 0.88).cgColor)
    }
    (str as NSString).draw(at: NSPoint(x: x - w / 2, y: y), withAttributes: a)
    ctx.restoreGState()
}

func pic(_ p: String) -> CGImage {
    let url = URL(fileURLWithPath: p) as CFURL
    guard let src = CGImageSourceCreateWithURL(url, nil),
          let img = CGImageSourceCreateImageAtIndex(src, 0, [kCGImageSourceShouldCacheImmediately: true] as CFDictionary) else {
        fatalError("Failed to load image: \(p)")
    }
    return img
}

let imgCEO      = pic("02_자료/01_사장님사진/기존보유/01_대표님_매장정돈판_4x5.jpg")
let imgLondon   = pic("02_자료/01_사장님사진/기존보유/04_대표님_2010_런던심포지엄.png")
let imgHamel    = pic("02_자료/02_수집물건/01_하멜표류기_1670_파리.jpg")
let imgCoree    = pic("02_자료/02_수집물건/03_요동조선지도_1750_MER_DE_COREE.jpg")
let imgPortrait = pic("02_자료/05_연출원화/04_대표님_아시아나3D합성_시안.png")

func place(_ a: CGImage, _ r: R) {
    ctx.saveGState()
    ctx.translateBy(x: r.minX, y: r.maxY)
    ctx.scaleBy(x: 1, y: -1)
    ctx.draw(a, in: R(origin: .zero, size: r.size))
    ctx.restoreGState()
}

func fill(_ a: CGImage, _ zoom: F = 1, _ x: F = 0.5, _ y: F = 0.5) {
    let scale = max(F(W) / F(a.width), F(H) / F(a.height)) * zoom
    let w = F(a.width) * scale, h = F(a.height) * scale
    place(a, R(x: (F(W) - w) * x, y: (F(H) - h) * y, width: w, height: h))
}

func film(_ key: String, _ idx: Int, _ maxIdx: Int) {
    let clamped = min(maxIdx, max(0, idx))
    place(pic(String(format: ".work/%@/%03d.jpg", key, clamped)), full)
}

func card(_ img: CGImage, _ cy: F, _ w: F, _ tilt: F = 0) {
    let h = w * F(img.height) / F(img.width)
    ctx.saveGState()
    ctx.translateBy(x: 360, y: cy)
    ctx.rotate(by: tilt)
    ctx.setShadow(offset: CGSize(width: 0, height: -8), blur: 26, color: col(0, 0.65).cgColor)
    rect(R(x: -w / 2 - 6, y: -h / 2 - 6, width: w + 12, height: h + 12), cream)
    ctx.setShadow(offset: .zero, blur: 0, color: nil)
    place(img, R(x: -w / 2, y: -h / 2, width: w, height: h))
    ctx.restoreGState()
}

struct Cue {
    let a: F
    let b: F
    let lines: [String]
    let hi: Bool
}

let rawCues = try! JSONSerialization.jsonObject(
    with: Data(contentsOf: URL(fileURLWithPath: "04_사운드/EP01_cues.json"))
) as! [[String: Any]]

let cues: [Cue] = rawCues.map { d in
    Cue(
        a: CGFloat(truncating: d["a"] as! NSNumber),
        b: CGFloat(truncating: d["b"] as! NSNumber),
        lines: d["lines"] as! [String],
        hi: d["hi"] as! Bool
    )
}

// 9 cinematic cuts across 54.0s
// 0: 0.00-5.50  Original EP01 Intro (kept intact)
// 1: 5.50-12.80 New Flow 3D European antiquarian shop dolly-in
// 2: 12.80-16.60 Backlit 3D shop + TJ Kim archival card ("중국 책이라고 했지요")
// 3: 16.60-21.00 3D mapbook opening ("그 고서상 말이 맞았어요")
// 4: 21.00-26.60 Real 1670 archival book card over dimmed 3D shop
// 5: 26.60-32.00 TJ Kim 3D rim-lit portrait push-in ("얼마나 부끄럽던지요")
// 6: 32.00-35.40 Real Yeonhui-dong antiquarian bookshelves (amber-graded)
// 7: 35.40-39.80 Real 1750 MER DE COREE map card over Yeonhui-dong map corner
// 8: 39.80-47.80 New Flow 3D antique map slow glide + 2010 London Symposium card (reflection questions)
// 9: 47.80-54.00 Signature ending card (brushed question + TJ Kim signature)
let cuts: [F] = [0.00, 5.50, 12.80, 16.60, 21.00, 26.60, 32.00, 35.40, 39.80, 47.80, 54.00]
let xfade: [F] = [0.00, 0.55, 0.36, 0.38, 0.36, 0.42, 0.38, 0.38, 0.48, 0.55]

func topPlate(_ en: String, _ ko: String, _ alpha: F) {
    guard alpha > 0.01 else { return }
    ctx.saveGState()
    ctx.setAlpha(alpha)
    gradient(R(x: 0, y: 0, width: 720, height: 320), col(0x070d16, 0.72), col(0x070d16, 0))
    text(en, 360, 126, 25, roman, gold, 580, 3.0)
    text(ko, 360, 166, 22, sans, cream, 560, 0.8)
    ctx.restoreGState()
}

func background(_ k: Int, _ t: F) {
    let q = minmax((t - cuts[k]) / (cuts[k + 1] - cuts[k]))
    let p = ease(q)
    rect(full, ink)

    switch k {
    case 0:
        // Original 002 EP01 intro (132 frames = 5.5s)
        film("intro_ep01", Int(round(t * 24)), 131)
        // Warm golden bloom in final 0.55s before entering 3D European bookshop
        if t > 4.95 {
            let glow = ease((t - 4.95) / 0.55)
            rect(full, col(0xffd896, 0.28 * glow))
        }

    case 1:
        // NEW Flow 3D European bookshop dolly-in (192 frames)
        film("ep01_shop", Int(round(q * 186)), 191)
        let pa = ease((t - 5.9) * 2.2) * ease((12.4 - t) * 2.5)
        topPlate("EUROPE  ·  ANTIQUARIAN SHOP", "유럽의 한 고서점", pa)

    case 2:
        // Punchline: Backlit 3D bookshop dimmed + TJ Kim archival photo card
        film("s52_paris", Int(round(q * 70)) + 15, 142)
        rect(full, col(0x08111b, 0.62))
        let pa = ease((t - 13.0) * 3.0) * ease((16.4 - t) * 3.0)
        topPlate("A  CONFIDENT  MISTAKE", "고지도·고서적 딜러  김태진", pa)
        card(imgCEO, 520 + 10 * p, 405 + 16 * p, -0.040 + 0.040 * p)

    case 3:
        // Realization 1: 3D antique book pages opening (mapbook)
        film("mapbook", Int(round(q * 88)) + 4, 94)
        rect(full, col(0x160e06, 0.24))
        let pa = ease((t - 16.9) * 2.6) * ease((20.7 - t) * 2.8)
        topPlate("OLD  KOREAN  RECORDS", "옛 책 속의 연호", pa)

    case 4:
        // Realization 2: Real 1670 archival book page over dimmed backlit shop
        film("s52_paris", Int(round(q * 55)) + 80, 142)
        rect(full, col(0x071019, 0.72))
        let pa = ease((t - 21.3) * 2.5) * ease((26.2 - t) * 2.5)
        topPlate("ARCHIVE  ·  1670  PARIS", "유럽에서 마주한 우리 기록", pa)
        card(imgHamel, 515 + 8 * p, 325 + 14 * p, 0.026 - 0.030 * p)

    case 5:
        // Emotional reflection: TJ Kim 3D rim-lit portrait smooth push-in
        fill(imgPortrait, 1.03 + 0.09 * p, 0.50, 0.34)
        rect(full, col(0x0a111a, 0.14))

    case 6:
        // Turning point: Real Yeonhui-dong antiquarian bookshelves (amber-graded)
        film("store_books", Int(round(q * 125)) + 8, 139)
        rect(full, col(0x091018, 0.24))
        gradient(R(x: 0, y: 640, width: 720, height: 480), col(0x040911, 0), col(0x040911, 0.78))
        let pa = ease((t - 32.3) * 2.5) * ease((35.1 - t) * 2.8)
        topPlate("SEOUL  ·  ARCHIVE", "제대로 배우기 위한 첫걸음", pa)

    case 7:
        // Collection begins: Real 1750 MER DE COREE map archival card over store_maps
        film("store_maps", Int(round(q * 105)) + 10, 119)
        rect(full, col(0x08111b, 0.70))
        let pa = ease((t - 35.7) * 2.5) * ease((39.5 - t) * 2.5)
        topPlate("1750  ·  KAU-LI  &  CORÉE", "고려와 조선의 자료를 모으다", pa)
        card(imgCoree, 536 + 10 * p, 485 + 22 * p, -0.032 + 0.036 * p)

    case 8:
        // Reflection questions: NEW Flow 3D map slow glide (early clean frames 0..86 only)
        film("ep07_mapfly", Int(round(q * 84)), 90)
        rect(full, col(0x08111b, 0.62))
        let pa = ease((t - 40.2) * 2.2) * ease((47.3 - t) * 2.2)
        topPlate("2010  ·  LONDON  SYMPOSIUM", "세계 속에서 찾은 우리 기록", pa)
        card(imgLondon, 520 + 12 * p, 560 + 20 * p, 0.025 - 0.028 * p)

    default:
        // Signature ending card over warm dimmed European bookshop
        film("ep01_shop", 150 + Int(round(q * 40)), 191)
        rect(full, col(0x070f18, 0.76))
        let enter = ease((t - 48.0) / 0.75)
        ctx.saveGState()
        ctx.setAlpha(enter)
        text("THE  MIND  OF  COLLECTING   ·   EP.01", 360, 325, 20, roman, gold, 580, 2.2)
        let lineW = 420 * ease((t - 48.1) / 0.85)
        rect(R(x: 360 - lineW / 2, y: 374, width: lineW, height: 1.5), col(0xffdf9e, 0.75))

        text("여러분은 처음에", 360, 448 + 10 * (1 - enter), 70, brush, cream, 610)
        text("왜 모으기 시작하셨나요?", 360, 534 + 10 * (1 - enter), 74, brush, gold, 630)

        text("수집의 마음", 360, 680, 30, serif, cream, 500, 4.0)
        text("김태진 드림", 360, 756, 56, brush, gold, 520)
        text("TJ  KIM    /    ㈜티메카코리아", 360, 868, 22, sans, cream, 560, 1.2)
        ctx.restoreGState()
    }
}

func frame(_ i: Int) {
    let t = F(i) / F(FPS)
    let k = cuts.lastIndex(where: { $0 <= t })!
    let localT = t - cuts[k]
    let dur = k < xfade.count ? xfade[k] : 0

    if k > 0 && localT < dur {
        background(k - 1, cuts[k])
        ctx.saveGState()
        ctx.setAlpha(ease(localT / dur))
        ctx.beginTransparencyLayer(auxiliaryInfo: nil)
        background(k, t)
        ctx.endTransparencyLayer()
        ctx.restoreGState()
        // Subtle warm golden light bridge right at intro -> 3D shop transition (5.50s)
        if k == 1 {
            let bridge = sin(minmax(localT / dur) * .pi)
            rect(full, col(0xffdf9e, 0.22 * bridge))
        }
    } else {
        background(k, t)
    }

    // Lower cinematic vignette & subtitles (skip during original intro 0..5.5s & ending card 47.8..54.0s)
    if k >= 1 && k <= 8 {
        gradient(R(x: 0, y: 740, width: 720, height: 375), col(0x020710, 0), col(0x030811, 0.84))
        rect(R(x: 0, y: 1115, width: 720, height: 165), col(0x030811, 0.84))
    }

    // Subtitles (active from 6.06s onwards; 0..5.5s already has built-in intro title & avatar)
    if t >= 5.60, let c = cues.first(where: { t >= $0.a && t <= $0.b }) {
        let enter = ease((t - c.a) * 8.0)
        let exit  = ease((c.b - t) * 9.0)
        ctx.saveGState()
        ctx.setAlpha((0.68 + 0.32 * enter) * minmax(exit))
        let baseY: F = c.lines.count > 1 ? 916 : 960
        for (idx, line) in c.lines.enumerated() {
            let y = baseY + F(idx) * 70 + 7 * (1 - enter)
            text(line, 360, y, c.hi ? 66 : 60, brush, c.hi ? gold : cream, 615)
        }
        ctx.restoreGState()
    }

    // Final smooth fade to deep ink
    if t > 52.85 {
        rect(full, col(0x030810, ease((t - 52.85) / 1.10)))
    }
}

func cover() {
    // 005-style 9:16 prestige thumbnail
    fill(imgPortrait, 1.06, 0.50, 0.22)
    gradient(R(x: 0, y: 0, width: 720, height: 360), col(0x070e17, 0.85), col(0x070e17, 0))
    gradient(R(x: 0, y: 690, width: 720, height: 590), col(0x060b13, 0), col(0x060b13, 0.94))

    text("수집의 마음  ·  EP.01", 360, 96, 26, sans, gold, 540, 2.2)
    text("눈앞에 두고도", 360, 770, 56, bold, cream, 620, -1)
    text("우리 책을", 360, 845, 118, brush, gold, 640, -1)
    text("못 알아봤습니다", 360, 960, 108, brush, gold, 650, -1)

    let lineW: F = 240
    rect(R(x: 360 - lineW / 2, y: 1100, width: lineW, height: 1.5), col(0xffdf9e, 0.7))
    text("김태진   ·   TJ KIM COLLECTION", 360, 1126, 22, sans, cream, 540, 1.8)
}

if CommandLine.arguments.contains("--cover") {
    cover()
    FileHandle.standardOutput.write(Data(bytesNoCopy: ctx.data!, count: W * H * 4, deallocator: .none))
    exit(0)
}

let preview = CommandLine.arguments.contains("--board")
let samples: [F] = [
    1.2, 3.8, 5.2, 6.8, 9.6, 11.8,
    13.8, 15.2, 17.8, 19.6, 22.4, 25.0,
    27.8, 30.2, 33.4, 36.6, 38.6, 41.8,
    43.2, 45.8, 48.8, 50.2, 51.8, 52.7
]

let frameIndices = preview ? samples.map { Int($0 * F(FPS)) } : Array(0..<TOTAL_FRAMES)
for i in frameIndices {
    autoreleasepool {
        frame(i)
        FileHandle.standardOutput.write(Data(bytesNoCopy: ctx.data!, count: W * H * 4, deallocator: .none))
    }
}

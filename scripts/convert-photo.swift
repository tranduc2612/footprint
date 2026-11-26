// Chuyển ảnh (HEIC/JPG/...) sang AVIF hoặc JPEG cho web: xoay đúng chiều, thu nhỏ, bỏ toàn bộ metadata (GPS, EXIF).
// Biên dịch: swiftc -O scripts/convert-photo.swift -o /tmp/convert-photo
// Dùng: /tmp/convert-photo <in> <out.avif> avif 0.65 2048
import ImageIO
import Foundation
import UniformTypeIdentifiers
let a = CommandLine.arguments
let src = CGImageSourceCreateWithURL(URL(fileURLWithPath: a[1]) as CFURL, nil)!
let opts: [CFString: Any] = [kCGImageSourceCreateThumbnailFromImageAlways: true,
  kCGImageSourceCreateThumbnailWithTransform: true, kCGImageSourceThumbnailMaxPixelSize: Int(a[5])!]
let thumb = CGImageSourceCreateThumbnailAtIndex(src, 0, opts as CFDictionary)!
// AVIF lưu màu ở nửa độ phân giải (4:2:0) nên MIAF yêu cầu kích thước chẵn.
// Ảnh có cạnh lẻ vẫn được macOS ghi ra nhưng thiếu brand `miaf`, và Chrome không hiển thị.
// Cắt bớt 1px ở cạnh lẻ để luôn ra kích thước chẵn.
let img = thumb.cropping(to: CGRect(x: 0, y: 0, width: thumb.width & ~1, height: thumb.height & ~1))!
let type = (a[3] == "avif" ? "public.avif" : "public.jpeg") as CFString
let dst = CGImageDestinationCreateWithURL(URL(fileURLWithPath: a[2]) as CFURL, type, 1, nil)!
CGImageDestinationAddImage(dst, img, [kCGImageDestinationLossyCompressionQuality: Double(a[4])!] as CFDictionary)
if !CGImageDestinationFinalize(dst) { print("FAIL"); exit(1) }

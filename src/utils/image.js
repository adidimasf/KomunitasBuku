const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
const UNREADABLE_IMAGE_ERROR =
  'Foto ini belum bisa dibaca. Coba pilih foto lain (JPG atau PNG).'
const MAX_DIMENSION = 512
const DEFAULT_QUALITY = 0.82
const MAX_OUTPUT_BYTES = 2 * 1024 * 1024 // 2 MB

function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)
    const img = new Image()

    img.onload = () => {
      URL.revokeObjectURL(objectUrl)
      resolve(img)
    }

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error(UNREADABLE_IMAGE_ERROR))
    }

    img.src = objectUrl
  })
}

function canvasToBlob(canvas, mimeType, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality)
  })
}

export function validateAvatarFile(file) {
  if (!file) {
    throw new Error('Silakan pilih file gambar terlebih dahulu.')
  }

  const mime = (file.type || '').toLowerCase()
  const nameLower = (file.name || '').toLowerCase()
  const hasAllowedExtension = /\.(jpe?g|png|webp|heic|heif)$/.test(nameLower)

  if (!ALLOWED_MIME_TYPES.includes(mime) && !hasAllowedExtension) {
    throw new Error('Format foto tidak didukung. Gunakan file JPG, PNG, atau WebP.')
  }
}

export async function compressAvatarImage(file, cropArea = null) {
  validateAvatarFile(file)

  const img = await loadImageFromFile(file)
  const srcWidth = img.naturalWidth || img.width
  const srcHeight = img.naturalHeight || img.height

  if (!srcWidth || !srcHeight) {
    throw new Error(UNREADABLE_IMAGE_ERROR)
  }

  let cropX = 0
  let cropY = 0
  let cropWidth = Math.min(srcWidth, srcHeight)
  let cropHeight = cropWidth

  if (
    cropArea &&
    Number.isFinite(cropArea.width) &&
    Number.isFinite(cropArea.height) &&
    cropArea.width > 0 &&
    cropArea.height > 0
  ) {
    cropX = Math.max(0, Math.min(srcWidth - 1, cropArea.x || 0))
    cropY = Math.max(0, Math.min(srcHeight - 1, cropArea.y || 0))
    cropWidth = Math.max(1, Math.min(srcWidth - cropX, cropArea.width))
    cropHeight = Math.max(1, Math.min(srcHeight - cropY, cropArea.height))
  } else {
    // Default center-crop square
    cropX = Math.floor((srcWidth - cropWidth) / 2)
    cropY = Math.floor((srcHeight - cropHeight) / 2)
  }

  const targetSize = Math.max(1, Math.min(MAX_DIMENSION, Math.round(Math.min(cropWidth, cropHeight))))

  const canvas = document.createElement('canvas')
  canvas.width = targetSize
  canvas.height = targetSize

  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Browser tidak mendukung pemrosesan gambar kanvas.')
  }

  try {
    ctx.fillStyle = '#FFFDF8'
    ctx.fillRect(0, 0, targetSize, targetSize)
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, cropX, cropY, cropWidth, cropHeight, 0, 0, targetSize, targetSize)
  } catch {
    throw new Error(UNREADABLE_IMAGE_ERROR)
  }

  // Prefer WebP (~0.82), fall back to JPEG if WebP encoding isn't supported
  let blob = await canvasToBlob(canvas, 'image/webp', DEFAULT_QUALITY)
  let ext = 'webp'
  let contentType = 'image/webp'

  if (!blob || blob.type !== 'image/webp') {
    blob = await canvasToBlob(canvas, 'image/jpeg', DEFAULT_QUALITY)
    ext = 'jpg'
    contentType = 'image/jpeg'
  }

  if (!blob) {
    throw new Error(UNREADABLE_IMAGE_ERROR)
  }

  if (blob.size > MAX_OUTPUT_BYTES) {
    throw new Error(
      'Ukuran foto setelah dikompresi masih melebihi 2 MB. Pilih foto lain yang lebih ringan.'
    )
  }

  return {
    blob,
    ext,
    contentType,
    size: blob.size,
    width: targetSize,
    height: targetSize,
  }
}

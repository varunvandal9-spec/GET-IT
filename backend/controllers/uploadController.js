const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads', 'products');
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

function ensureUploadDir() {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

function detectImageExtension(buffer) {
  if (!buffer || buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpg';
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47 &&
    buffer[4] === 0x0d && buffer[5] === 0x0a && buffer[6] === 0x1a && buffer[7] === 0x0a
  ) return 'png';
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) return 'webp';
  return null;
}

exports.uploadProductImage = (req, res, next) => {
  try {
    const { dataUrl } = req.body;
    if (!dataUrl || typeof dataUrl !== 'string') {
      return res.status(400).json({ success: false, message: 'Image data is required.' });
    }

    const match = dataUrl.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      return res.status(400).json({
        success: false,
        message: 'Only valid JPEG, PNG, or WebP images are supported.'
      });
    }

    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > MAX_BYTES) {
      return res.status(413).json({
        success: false,
        message: 'Image exceeds maximum allowed size of 5 MB.'
      });
    }

    // Strict magic-byte validation to prevent disguised executable/HTML uploads
    const ext = detectImageExtension(buffer);
    if (!ext) {
      return res.status(400).json({
        success: false,
        message: 'Uploaded file failed image signature verification.'
      });
    }

    ensureUploadDir();
    const filename = `${crypto.randomUUID()}.${ext}`;
    const fullPath = path.join(UPLOAD_DIR, filename);
    fs.writeFileSync(fullPath, buffer);

    return res.status(201).json({
      success: true,
      message: 'Product image uploaded successfully.',
      url: `/uploads/products/${filename}`,
      size: buffer.length
    });
  } catch (error) {
    next(error);
  }
};

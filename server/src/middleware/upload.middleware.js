import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Uploads stored in configured UPLOAD_DIR or default server/uploads outside web-accessible client directory
const UPLOADS_DIR = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.resolve(__dirname, '../../uploads');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Supported file extensions
export const ALLOWED_EXTENSIONS = new Set([
  '.pdf',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.ppt',
  '.pptx',
  '.txt',
  '.csv',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
]);

// Blocked dangerous extensions
const BLOCKED_EXTENSIONS = new Set([
  '.exe',
  '.bat',
  '.cmd',
  '.sh',
  '.js',
  '.mjs',
  '.cjs',
  '.vbs',
  '.php',
  '.py',
  '.bin',
  '.dll',
  '.so',
  '.msi',
  '.jar',
  '.apk',
]);

// Supported MIME types
export const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
  'text/csv',
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
]);

// Magic byte signatures for file validation
export const validateFileSignature = (filePath, ext) => {
  try {
    const buffer = Buffer.alloc(16);
    const fd = fs.openSync(filePath, 'r');
    fs.readSync(fd, buffer, 0, 16, 0);
    fs.closeSync(fd);

    // Executable check (MZ for DOS/PE/EXE, 7F 45 4C 46 for ELF)
    if (buffer[0] === 0x4d && buffer[1] === 0x5a) {
      return { valid: false, reason: 'Executable PE/MZ file signatures are strictly prohibited' };
    }
    if (buffer[0] === 0x7f && buffer[1] === 0x45 && buffer[2] === 0x4c && buffer[3] === 0x46) {
      return { valid: false, reason: 'Executable ELF binary signatures are strictly prohibited' };
    }

    const lowerExt = ext.toLowerCase();

    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (lowerExt === '.png') {
      const isPng =
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47;
      if (!isPng) return { valid: false, reason: 'File content does not match valid PNG signature' };
    }

    // JPEG: FF D8 FF
    if (lowerExt === '.jpg' || lowerExt === '.jpeg') {
      const isJpg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
      if (!isJpg) return { valid: false, reason: 'File content does not match valid JPEG signature' };
    }

    // PDF: 25 50 44 46 (%PDF)
    if (lowerExt === '.pdf') {
      const isPdf =
        buffer[0] === 0x25 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x44 &&
        buffer[3] === 0x46;
      if (!isPdf) return { valid: false, reason: 'File content does not match valid PDF signature' };
    }

    // Modern MS Office documents (.docx, .xlsx, .pptx are PK zip files): 50 4B 03 04
    if (['.docx', '.xlsx', '.pptx'].includes(lowerExt)) {
      const isZip = buffer[0] === 0x50 && buffer[1] === 0x4b;
      if (!isZip) return { valid: false, reason: 'File content does not match valid Office OpenXML signature' };
    }

    // WEBP: RIFF....WEBP (52 49 46 46 .... 57 45 42 50)
    if (lowerExt === '.webp') {
      const isRiff = buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46;
      const isWebp = buffer[8] === 0x57 && buffer[9] === 0x45 && buffer[10] === 0x42 && buffer[11] === 0x50;
      if (!isRiff || !isWebp) return { valid: false, reason: 'File content does not match valid WEBP signature' };
    }

    return { valid: true };
  } catch (err) {
    return { valid: false, reason: err.message };
  }
};

// Storage configuration with secure unique filename generation
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    // Generate unpredictable unique server filename
    const uniqueId = crypto.randomUUID ? crypto.randomUUID() : crypto.randomBytes(16).toString('hex');
    const sanitizedExt = path.extname(file.originalname).toLowerCase();
    cb(null, `${uniqueId}${sanitizedExt}`);
  },
});

// Extension and preliminary MIME filter
const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();

  // Explicitly reject path traversal attempts
  if (file.originalname.includes('..') || file.originalname.includes('/') || file.originalname.includes('\\')) {
    return cb(new Error('Invalid filename: Path traversal detected'));
  }

  // Reject blocked extensions immediately
  if (BLOCKED_EXTENSIONS.has(ext)) {
    return cb(new Error(`Executable and script files (${ext}) are strictly prohibited`));
  }

  // Reject unsupported extensions
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return cb(new Error(`Unsupported file extension: ${ext}. Supported formats include PDF, Word, Excel, PowerPoint, Text, and Images.`));
  }

  cb(null, true);
};

// Multer upload instance
export const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB maximum file size
  },
  fileFilter,
});

export { UPLOADS_DIR };
export default upload;

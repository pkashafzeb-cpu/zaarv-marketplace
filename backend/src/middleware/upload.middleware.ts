import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { isCloudinaryConfigured } from '../utils/cloudinary';

const kycStoragePath = path.join(__dirname, '../../storage/kyc');
const productStoragePath = path.join(__dirname, '../../storage/products');

if (!fs.existsSync(kycStoragePath)) fs.mkdirSync(kycStoragePath, { recursive: true });
if (!fs.existsSync(productStoragePath)) fs.mkdirSync(productStoragePath, { recursive: true });

// Disallowed executable and script extensions
const DANGEROUS_EXTENSIONS = [
  '.exe', '.bat', '.cmd', '.sh', '.bin', '.msi', '.vbs', 
  '.js', '.ts', '.py', '.php', '.pl', '.cgi', '.jar', '.com', '.scr', '.pif', '.svg'
];

// KYC allowed formats: documents and ID images
const KYC_ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.pdf'];
const KYC_ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf'
];

// Product media allowed formats: images and video clips
const PRODUCT_ALLOWED_EXTENSIONS = [
  '.jpg', '.jpeg', '.png', '.webp', '.gif',
  '.mp4', '.webm', '.mov'
];
const PRODUCT_ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
  'video/quicktime'
];

const createStorage = (destination: string) => multer.diskStorage({
  destination: (req, file, cb) => cb(null, destination),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeFilename = `${crypto.randomUUID()}${ext}`;
    cb(null, safeFilename);
  }
});

const isExecutableOrDangerous = (filename: string): boolean => {
  const lower = filename.toLowerCase();
  return DANGEROUS_EXTENSIONS.some(ext => lower.endsWith(ext) || lower.includes(`${ext}.`));
};

const kycFileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const ext = path.extname(file.originalname).toLowerCase();

  if (isExecutableOrDangerous(file.originalname)) {
    return cb(new Error('Executable or potentially unsafe files are strictly prohibited.'));
  }

  if (!KYC_ALLOWED_EXTENSIONS.includes(ext) || !KYC_ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    return cb(new Error(`Invalid file type for KYC verification. Allowed: ${KYC_ALLOWED_EXTENSIONS.join(', ')}`));
  }

  cb(null, true);
};

const productFileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const ext = path.extname(file.originalname).toLowerCase();

  if (isExecutableOrDangerous(file.originalname)) {
    return cb(new Error('Executable or potentially unsafe files are strictly prohibited.'));
  }

  if (!PRODUCT_ALLOWED_EXTENSIONS.includes(ext) || !PRODUCT_ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    return cb(new Error(`Invalid file type for product media. Allowed: ${PRODUCT_ALLOWED_EXTENSIONS.join(', ')}`));
  }

  cb(null, true);
};

export const uploadKYC = multer({ 
  storage: createStorage(kycStoragePath),
  limits: { 
    fileSize: 10 * 1024 * 1024, // 10MB per KYC document
    files: 5
  }, 
  fileFilter: kycFileFilter 
});

export const uploadProduct = multer({ 
  storage: isCloudinaryConfigured() ? multer.memoryStorage() : createStorage(productStoragePath),
  limits: { 
    fileSize: 50 * 1024 * 1024, // 50MB for videos and high-res photos
    files: 20
  }, 
  fileFilter: productFileFilter 
});

const evidenceStoragePath = path.join(__dirname, '../../storage/evidence');
if (!fs.existsSync(evidenceStoragePath)) fs.mkdirSync(evidenceStoragePath, { recursive: true });

export const uploadEvidence = multer({
  storage: isCloudinaryConfigured() ? multer.memoryStorage() : createStorage(evidenceStoragePath),
  storage: createStorage(evidenceStoragePath),
  limits: {
    fileSize: 15 * 1024 * 1024, // 15MB for evidence documents/images
    files: 1
  },
  fileFilter: kycFileFilter
});

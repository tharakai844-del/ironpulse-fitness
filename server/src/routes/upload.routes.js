import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import prisma from '../config/prisma.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();
const uploadDir = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const allowedMimes = new Set(['image/jpeg', 'image/png', 'image/webp']);

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext) ? ext : '.png';
    cb(null, `${crypto.randomUUID()}${safeExt}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!allowedMimes.has(file.mimetype)) {
      return cb(new Error('Only JPEG, PNG, and WebP images are allowed'));
    }
    cb(null, true);
  },
});

const hasValidImageMagicBytes = (filePath) => {
  const fd = fs.openSync(filePath, 'r');
  const buf = Buffer.alloc(12);
  fs.readSync(fd, buf, 0, 12, 0);
  fs.closeSync(fd);
  const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  const isWebp = buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP';
  return isJpeg || isPng || isWebp;
};

// Upload user profile photo (Member, Trainer, Staff, Admin)
router.post('/profile-photo', authenticate, upload.single('image'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No image file provided' });
    if (!hasValidImageMagicBytes(req.file.path)) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ message: 'Invalid image file content' });
    }
    const avatarUrl = `/api/uploads/file/${req.file.filename}`;
    await prisma.user.update({
      where: { id: req.user.id },
      data: { avatarUrl },
    });
    res.status(201).json({ avatarUrl });
  } catch (err) {
    next(err);
  }
});

// Admin: upload public gallery/hero asset
router.post('/public-asset', authenticate, authorize('ADMIN'), upload.single('image'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No image file provided' });
    const url = `/api/uploads/file/${req.file.filename}`;
    const asset = await prisma.mediaAsset.create({
      data: {
        title: req.body.title || 'Gym Media',
        category: req.body.category || 'GALLERY',
        url,
      },
    });
    res.status(201).json({ asset });
  } catch (err) {
    next(err);
  }
});

// Safe file retrieval (prevents path traversal)
router.get('/file/:filename', (req, res) => {
  const safeName = path.basename(req.params.filename);
  const filePath = path.join(uploadDir, safeName);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ message: 'File not found' });
  }
  res.sendFile(filePath);
});

export default router;

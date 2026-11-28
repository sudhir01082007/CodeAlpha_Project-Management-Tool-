import express from 'express';
import multer from 'multer';
import protect from '../middleware/auth.middleware.js';
import upload from '../middleware/upload.middleware.js';
import {
  uploadFile,
  getProjectFiles,
  downloadFile,
  deleteFile,
  updateFile,
} from '../controllers/file.controller.js';

const router = express.Router();

// All file routes require authentication
router.use(protect);

// Wrapper for Multer to handle upload size and extension errors gracefully
const handleMulterUpload = (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          message: 'File size exceeds maximum allowed limit of 10 MB',
        });
      }
      return res.status(400).json({
        success: false,
        message: `Upload error: ${err.message}`,
      });
    } else if (err) {
      return res.status(400).json({
        success: false,
        message: err.message || 'File upload rejected',
      });
    }
    next();
  });
};

// POST /api/files/upload
router.post('/upload', handleMulterUpload, uploadFile);

// GET /api/files/project/:projectId
router.get('/project/:projectId', getProjectFiles);

// GET /api/files/:id/download
router.get('/:id/download', downloadFile);

// PUT /api/files/:id
router.put('/:id', updateFile);

// DELETE /api/files/:id
router.delete('/:id', deleteFile);

export default router;

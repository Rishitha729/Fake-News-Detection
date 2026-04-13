import express from 'express';
import { detect, getAll } from '../controllers/newsControllers.js';
import protect from '../../middlewares/auth.js';

const router = express.Router();

router.post('/detect', protect, detect);
router.get('/history', protect, getAll);

export default router;

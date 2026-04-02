import express from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import * as controller from '../controllers/promotionsController';

const router = express.Router();

router.post('/single', asyncHandler(controller.promoteSingle));
router.post('/bulk', asyncHandler(controller.promoteBulk));

export default router;


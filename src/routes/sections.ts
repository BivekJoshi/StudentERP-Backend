import express from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import * as controller from '../controllers/sectionsController';

const router = express.Router();

router.get('/', asyncHandler(controller.listSections));
router.get('/by-class/:classId', asyncHandler(controller.listSectionsByClass));
router.get('/:id', asyncHandler(controller.getSection));
router.post('/', asyncHandler(controller.createSection));
router.put('/:id', asyncHandler(controller.updateSection));
router.delete('/:id', asyncHandler(controller.deleteSection));

export default router;


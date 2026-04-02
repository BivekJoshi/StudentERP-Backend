import express from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import * as controller from '../controllers/curriculumVersionsController';

const router = express.Router();

router.get('/', asyncHandler(controller.listCurriculumVersions));
router.get('/:id', asyncHandler(controller.getCurriculumVersion));
router.post('/', asyncHandler(controller.createCurriculumVersion));
router.put('/:id', asyncHandler(controller.updateCurriculumVersion));
router.delete('/:id', asyncHandler(controller.deleteCurriculumVersion));

export default router;


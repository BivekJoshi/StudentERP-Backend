import express from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import * as controller from '../controllers/curriculumVersionSubjectsController';

const router = express.Router();

router.get('/', asyncHandler(controller.listCurriculumVersionSubjects));
router.get('/:id', asyncHandler(controller.getCurriculumVersionSubject));
router.post('/', asyncHandler(controller.createCurriculumVersionSubject));
router.put('/:id', asyncHandler(controller.updateCurriculumVersionSubject));
router.delete('/:id', asyncHandler(controller.deleteCurriculumVersionSubject));

export default router;


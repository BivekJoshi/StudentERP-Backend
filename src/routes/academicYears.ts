import express from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import * as controller from '../controllers/academicYearsController';

const router = express.Router();

router.get('/', asyncHandler(controller.listAcademicYears));
router.get('/:id', asyncHandler(controller.getAcademicYear));
router.post('/', asyncHandler(controller.createAcademicYear));
router.put('/:id', asyncHandler(controller.updateAcademicYear));
router.delete('/:id', asyncHandler(controller.deleteAcademicYear));

export default router;


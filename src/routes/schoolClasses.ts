import express from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import * as controller from '../controllers/schoolClassesController';

const router = express.Router();

router.get('/', asyncHandler(controller.listSchoolClasses));
router.get('/:id', asyncHandler(controller.getSchoolClass));
router.get('/:id/students', asyncHandler(controller.listStudentsByClass));
router.post('/', asyncHandler(controller.createSchoolClass));
router.put('/:id', asyncHandler(controller.updateSchoolClass));
router.delete('/:id', asyncHandler(controller.deleteSchoolClass));

export default router;


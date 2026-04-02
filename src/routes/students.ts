import express from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import * as controller from '../controllers/studentsController';

const router = express.Router();

router.get('/', asyncHandler(controller.listStudents));
router.get('/by-class/:classId', asyncHandler(controller.listStudentsByClass));
router.get('/by-section/:sectionId', asyncHandler(controller.listStudentsBySection));
router.get('/:id', asyncHandler(controller.getStudent));
router.post('/', asyncHandler(controller.createStudent));
router.put('/:id', asyncHandler(controller.updateStudent));
router.delete('/:id', asyncHandler(controller.deleteStudent));

export default router;

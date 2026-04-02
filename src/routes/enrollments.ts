import express from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import * as controller from '../controllers/enrollmentsController';

const router = express.Router();

router.get('/', asyncHandler(controller.listEnrollments));
router.get('/:id', asyncHandler(controller.getEnrollment));
router.post('/', asyncHandler(controller.createEnrollment));
router.put('/:id', asyncHandler(controller.updateEnrollment));
router.delete('/:id', asyncHandler(controller.deleteEnrollment));

export default router;


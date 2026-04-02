import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
dotenv.config();
import fs from 'fs';
import path from 'path';
import studentsRouter from './routes/students';
import academicYearsRouter from './routes/academicYears';
import schoolClassesRouter from './routes/schoolClasses';
import sectionsRouter from './routes/sections';
import enrollmentsRouter from './routes/enrollments';
import curriculumVersionsRouter from './routes/curriculumVersions';
import curriculumVersionSubjectsRouter from './routes/curriculumVersionSubjects';
import promotionsRouter from './routes/promotions';
import pool from './db';
import errorHandler from './middleware/errorHandler';

const app = express();
app.use(cors());
app.use(express.json());

app.use('/students', studentsRouter);
app.use('/academic-years', academicYearsRouter);
app.use('/classes', schoolClassesRouter);
app.use('/sections', sectionsRouter);
app.use('/enrollments', enrollmentsRouter);
app.use('/curriculum-versions', curriculumVersionsRouter);
app.use('/curriculum-version-subjects', curriculumVersionSubjectsRouter);
app.use('/promotions', promotionsRouter);

// centralized error handler
app.use(errorHandler);

const port = Number(process.env.PORT || 4000);
app.get('/', (_req, res) => res.send('StudentERP Backend'));
app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
});

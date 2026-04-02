import { Request, Response } from 'express';
import pool from '../db';
import { Enrollment } from '../models/enrollment';

export const listEnrollments = async (_req: Request, res: Response) => {
  const result = await pool.query('SELECT * FROM enrollments ORDER BY id');
  res.json(result.rows);
};

export const getEnrollment = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const result = await pool.query('SELECT * FROM enrollments WHERE id = $1', [id]);
  if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
  res.json(result.rows[0]);
};

export const createEnrollment = async (req: Request, res: Response) => {
  const { studentId, academicYearId, classId, sectionId, rollNumber, status } = req.body as Enrollment;

  if (!studentId || !academicYearId || !classId || !sectionId || !rollNumber) {
    return res.status(400).json({ error: 'studentId, academicYearId, classId, sectionId, rollNumber required' });
  }

  try {
    const result = await pool.query(
      'INSERT INTO enrollments (student_id, academic_year_id, class_id, section_id, roll_number, status) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
      [studentId, academicYearId, classId, sectionId, rollNumber, status || 'Enrolled']
    );
    res.status(201).json(result.rows[0]);
  } catch (err: any) {
    if (err?.code === '23505') {
      return res.status(409).json({ error: 'Enrollment already exists for this student and academic year' });
    }
    throw err;
  }
};

export const updateEnrollment = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const { studentId, academicYearId, classId, sectionId, rollNumber, status } = req.body as Enrollment;

  if (!studentId || !academicYearId || !classId || !sectionId || !rollNumber) {
    return res.status(400).json({ error: 'studentId, academicYearId, classId, sectionId, rollNumber required' });
  }

  try {
    const result = await pool.query(
      'UPDATE enrollments SET student_id = $1, academic_year_id = $2, class_id = $3, section_id = $4, roll_number = $5, status = $6 WHERE id = $7 RETURNING *',
      [studentId, academicYearId, classId, sectionId, rollNumber, status || 'Enrolled', id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err: any) {
    if (err?.code === '23505') {
      return res.status(409).json({ error: 'Enrollment already exists for this student and academic year' });
    }
    throw err;
  }
};

export const deleteEnrollment = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const result = await pool.query('DELETE FROM enrollments WHERE id = $1 RETURNING *', [id]);
  if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
  res.json({ success: true });
};

export const listEnrollmentsByAcademicYear = async (req: Request, res: Response) => {
  const academicYearId = Number(req.params.academicYearId);
  const result = await pool.query(
    `SELECT e.*,
            s.id AS student_id,
            concat_ws(' ', s.first_name, s.last_name) AS student_name,
            ay.year_name AS academic_year_name,
            c.class_name,
            sec.section_name
     FROM enrollments e
     JOIN students s ON s.id = e.student_id
     JOIN academic_years ay ON ay.id = e.academic_year_id
     JOIN classes c ON c.id = e.class_id
     JOIN sections sec ON sec.id = e.section_id
     WHERE e.academic_year_id = $1
     ORDER BY e.roll_number`,
    [academicYearId]
  );
  res.json(result.rows);
};

export const listEnrollmentsByClass = async (req: Request, res: Response) => {
  const classId = Number(req.params.classId);
  const result = await pool.query(
    `SELECT e.*,
            s.id AS student_id,
            concat_ws(' ', s.first_name, s.last_name) AS student_name,
            ay.year_name AS academic_year_name,
            c.class_name,
            sec.section_name
     FROM enrollments e
     JOIN students s ON s.id = e.student_id
     JOIN academic_years ay ON ay.id = e.academic_year_id
     JOIN classes c ON c.id = e.class_id
     JOIN sections sec ON sec.id = e.section_id
     WHERE e.class_id = $1
     ORDER BY ay.start_date, e.roll_number`,
    [classId]
  );
  res.json(result.rows);
};


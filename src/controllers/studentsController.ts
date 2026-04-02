import { Request, Response } from 'express';
import pool from '../db';
import { Student } from '../models/student';

export const listStudents = async (_req: Request, res: Response) => {
  const result = await pool.query('SELECT * FROM students ORDER BY id');
  res.json(result.rows);
};

export const getStudent = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const result = await pool.query('SELECT * FROM students WHERE id = $1', [id]);
  if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
  res.json(result.rows[0]);
};

export const createStudent = async (req: Request, res: Response) => {
  const { name, email, age } = req.body as Student;
  if (!name || !email) return res.status(400).json({ error: 'name and email required' });
  try {
    const result = await pool.query(
      'INSERT INTO students (name, email, age) VALUES ($1, $2, $3) RETURNING *',
      [name, email, age || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err: any) {
    if (err?.code === '23505') return res.status(409).json({ error: 'Email already exists' });
    throw err;
  }
};

export const updateStudent = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const { name, email, age } = req.body as Student;
  try {
    const result = await pool.query(
      'UPDATE students SET name = $1, email = $2, age = $3 WHERE id = $4 RETURNING *',
      [name, email, age, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err: any) {
    if (err?.code === '23505') return res.status(409).json({ error: 'Email already exists' });
    throw err;
  }
};

export const deleteStudent = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const result = await pool.query('DELETE FROM students WHERE id = $1 RETURNING *', [id]);
  if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
  res.json({ success: true });
};

export const listStudentsByClass = async (req: Request, res: Response) => {
  const classId = Number(req.params.classId);
  const academicYearIdRaw = req.query.academicYearId;
  const academicYearId = academicYearIdRaw ? Number(academicYearIdRaw) : undefined;

  const query = academicYearId
    ? `SELECT e.*,
             s.id AS student_id,
             s.name AS student_name,
             ay.year_name AS academic_year_name,
             c.class_name,
             sec.section_name
       FROM enrollments e
       JOIN students s ON s.id = e.student_id
       JOIN academic_years ay ON ay.id = e.academic_year_id
       JOIN classes c ON c.id = e.class_id
       JOIN sections sec ON sec.id = e.section_id
       WHERE e.class_id = $1 AND e.academic_year_id = $2
       ORDER BY ay.start_date, e.roll_number`
    : `SELECT e.*,
             s.id AS student_id,
             s.name AS student_name,
             ay.year_name AS academic_year_name,
             c.class_name,
             sec.section_name
       FROM enrollments e
       JOIN students s ON s.id = e.student_id
       JOIN academic_years ay ON ay.id = e.academic_year_id
       JOIN classes c ON c.id = e.class_id
       JOIN sections sec ON sec.id = e.section_id
       WHERE e.class_id = $1
       ORDER BY ay.start_date, e.roll_number`;

  const params = academicYearId ? [classId, academicYearId] : [classId];
  const result = await pool.query(query, params);
  res.json(result.rows);
};

export const listStudentsBySection = async (req: Request, res: Response) => {
  const sectionId = Number(req.params.sectionId);
  const academicYearIdRaw = req.query.academicYearId;
  const academicYearId = academicYearIdRaw ? Number(academicYearIdRaw) : undefined;

  const query = academicYearId
    ? `SELECT e.*,
             s.id AS student_id,
             s.name AS student_name,
             ay.year_name AS academic_year_name,
             c.class_name,
             sec.section_name
       FROM enrollments e
       JOIN students s ON s.id = e.student_id
       JOIN academic_years ay ON ay.id = e.academic_year_id
       JOIN classes c ON c.id = e.class_id
       JOIN sections sec ON sec.id = e.section_id
       WHERE e.section_id = $1 AND e.academic_year_id = $2
       ORDER BY ay.start_date, e.roll_number`
    : `SELECT e.*,
             s.id AS student_id,
             s.name AS student_name,
             ay.year_name AS academic_year_name,
             c.class_name,
             sec.section_name
       FROM enrollments e
       JOIN students s ON s.id = e.student_id
       JOIN academic_years ay ON ay.id = e.academic_year_id
       JOIN classes c ON c.id = e.class_id
       JOIN sections sec ON sec.id = e.section_id
       WHERE e.section_id = $1
       ORDER BY ay.start_date, e.roll_number`;

  const params = academicYearId ? [sectionId, academicYearId] : [sectionId];
  const result = await pool.query(query, params);
  res.json(result.rows);
};

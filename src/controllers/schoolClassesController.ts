import { Request, Response } from 'express';
import pool from '../db';
import { SchoolClass } from '../models/schoolClass';

export const listSchoolClasses = async (_req: Request, res: Response) => {
  const result = await pool.query('SELECT * FROM classes ORDER BY id');
  res.json(result.rows);
};

export const getSchoolClass = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const result = await pool.query('SELECT * FROM classes WHERE id = $1', [id]);
  if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
  res.json(result.rows[0]);
};

export const createSchoolClass = async (req: Request, res: Response) => {
  const { className, baseTuitionFee } = req.body as SchoolClass;
  if (!className) return res.status(400).json({ error: 'className required' });

  try {
    const result = await pool.query(
      'INSERT INTO classes (class_name, base_tuition_fee) VALUES ($1, $2) RETURNING *',
      [className, baseTuitionFee ?? 0]
    );
    res.status(201).json(result.rows[0]);
  } catch (err: any) {
    if (err?.code === '23505') return res.status(409).json({ error: 'Class already exists' });
    throw err;
  }
};

export const updateSchoolClass = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const { className, baseTuitionFee } = req.body as SchoolClass;
  if (!className) return res.status(400).json({ error: 'className required' });

  try {
    const result = await pool.query(
      'UPDATE classes SET class_name = $1, base_tuition_fee = $2 WHERE id = $3 RETURNING *',
      [className, baseTuitionFee ?? 0, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err: any) {
    if (err?.code === '23505') return res.status(409).json({ error: 'Class already exists' });
    throw err;
  }
};

export const deleteSchoolClass = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const result = await pool.query('DELETE FROM classes WHERE id = $1 RETURNING *', [id]);
  if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
  res.json({ success: true });
};

export const listStudentsByClass = async (req: Request, res: Response) => {
  const classId = Number(req.params.id);
  const academicYearIdRaw = req.query.academicYearId;
  const academicYearId = academicYearIdRaw ? Number(academicYearIdRaw) : undefined;

  const query = academicYearId
    ? `SELECT e.*,
             s.id AS student_id,
             concat_ws(' ', s.first_name, s.last_name) AS student_name,
             ay.year_name AS academic_year_name,
             sec.section_name
       FROM enrollments e
       JOIN students s ON s.id = e.student_id
       JOIN academic_years ay ON ay.id = e.academic_year_id
       JOIN sections sec ON sec.id = e.section_id
       WHERE e.class_id = $1 AND e.academic_year_id = $2
       ORDER BY ay.start_date, e.roll_number`
    : `SELECT e.*,
             s.id AS student_id,
             concat_ws(' ', s.first_name, s.last_name) AS student_name,
             ay.year_name AS academic_year_name,
             sec.section_name
       FROM enrollments e
       JOIN students s ON s.id = e.student_id
       JOIN academic_years ay ON ay.id = e.academic_year_id
       JOIN sections sec ON sec.id = e.section_id
       WHERE e.class_id = $1
       ORDER BY ay.start_date, e.roll_number`;

  const params = academicYearId ? [classId, academicYearId] : [classId];
  const result = await pool.query(query, params);
  res.json(result.rows);
};


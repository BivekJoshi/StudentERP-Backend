import { Request, Response } from 'express';
import pool from '../db';
import { AcademicYear } from '../models/academicYear';

export const listAcademicYears = async (_req: Request, res: Response) => {
  const result = await pool.query('SELECT * FROM academic_years ORDER BY id');
  res.json(result.rows);
};

export const getAcademicYear = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const result = await pool.query('SELECT * FROM academic_years WHERE id = $1', [id]);
  if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
  res.json(result.rows[0]);
};

export const createAcademicYear = async (req: Request, res: Response) => {
  const { yearName, startDate, endDate, isActive } = req.body as AcademicYear;
  if (!yearName || !startDate || !endDate) {
    return res.status(400).json({ error: 'yearName, startDate and endDate required' });
  }

  try {
    const result = await pool.query(
      'INSERT INTO academic_years (year_name, start_date, end_date, is_active) VALUES ($1, $2, $3, $4) RETURNING *',
      [yearName, startDate, endDate, typeof isActive === 'boolean' ? isActive : false]
    );
    res.status(201).json(result.rows[0]);
  } catch (err: any) {
    if (err?.code === '23505') return res.status(409).json({ error: 'Academic year already exists' });
    throw err;
  }
};

export const updateAcademicYear = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const { yearName, startDate, endDate, isActive } = req.body as AcademicYear;

  if (!yearName || !startDate || !endDate) {
    return res.status(400).json({ error: 'yearName, startDate and endDate required' });
  }

  try {
    const result = await pool.query(
      'UPDATE academic_years SET year_name = $1, start_date = $2, end_date = $3, is_active = $4 WHERE id = $5 RETURNING *',
      [yearName, startDate, endDate, typeof isActive === 'boolean' ? isActive : false, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err: any) {
    if (err?.code === '23505') return res.status(409).json({ error: 'Academic year already exists' });
    throw err;
  }
};

export const deleteAcademicYear = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const result = await pool.query('DELETE FROM academic_years WHERE id = $1 RETURNING *', [id]);
  if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
  res.json({ success: true });
};


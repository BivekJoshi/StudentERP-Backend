import { Request, Response } from 'express';
import pool from '../db';
import { CurriculumVersion } from '../models/curriculumVersion';

export const listCurriculumVersions = async (_req: Request, res: Response) => {
  const result = await pool.query('SELECT * FROM curriculum_versions ORDER BY id');
  res.json(result.rows);
};

export const getCurriculumVersion = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const result = await pool.query('SELECT * FROM curriculum_versions WHERE id = $1', [id]);
  if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
  res.json(result.rows[0]);
};

export const createCurriculumVersion = async (req: Request, res: Response) => {
  const { academicYearId, classId, versionName, description } = req.body as CurriculumVersion;
  if (!academicYearId || !classId || !versionName) {
    return res
      .status(400)
      .json({ error: 'academicYearId, classId and versionName required' });
  }

  try {
    const result = await pool.query(
      'INSERT INTO curriculum_versions (academic_year_id, class_id, version_name, description) VALUES ($1, $2, $3, $4) RETURNING *',
      [academicYearId, classId, versionName, description ?? null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err: any) {
    if (err?.code === '23505') return res.status(409).json({ error: 'Curriculum version already exists' });
    throw err;
  }
};

export const updateCurriculumVersion = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const { academicYearId, classId, versionName, description } = req.body as CurriculumVersion;

  if (!academicYearId || !classId || !versionName) {
    return res
      .status(400)
      .json({ error: 'academicYearId, classId and versionName required' });
  }

  try {
    const result = await pool.query(
      'UPDATE curriculum_versions SET academic_year_id = $1, class_id = $2, version_name = $3, description = $4 WHERE id = $5 RETURNING *',
      [academicYearId, classId, versionName, description ?? null, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err: any) {
    if (err?.code === '23505') return res.status(409).json({ error: 'Curriculum version already exists' });
    throw err;
  }
};

export const deleteCurriculumVersion = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const result = await pool.query('DELETE FROM curriculum_versions WHERE id = $1 RETURNING *', [id]);
  if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
  res.json({ success: true });
};


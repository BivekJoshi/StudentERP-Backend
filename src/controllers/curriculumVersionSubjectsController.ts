import { Request, Response } from 'express';
import pool from '../db';
import { CurriculumVersionSubject } from '../models/curriculumVersionSubject';

export const listCurriculumVersionSubjects = async (_req: Request, res: Response) => {
  const result = await pool.query(
    `SELECT cvs.*, s.subject_name
     FROM curriculum_version_subjects cvs
     JOIN subjects s ON s.id = cvs.subject_id
     ORDER BY cvs.curriculum_version_id, cvs.sort_order, cvs.id`
  );
  res.json(result.rows);
};

export const getCurriculumVersionSubject = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const result = await pool.query(
    `SELECT cvs.*, s.subject_name
     FROM curriculum_version_subjects cvs
     JOIN subjects s ON s.id = cvs.subject_id
     WHERE cvs.id = $1`,
    [id]
  );
  if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
  res.json(result.rows[0]);
};

export const createCurriculumVersionSubject = async (req: Request, res: Response) => {
  const { curriculumVersionId, subjectId, sortOrder } = req.body as CurriculumVersionSubject;
  if (!curriculumVersionId || !subjectId) {
    return res.status(400).json({ error: 'curriculumVersionId and subjectId required' });
  }

  try {
    const result = await pool.query(
      'INSERT INTO curriculum_version_subjects (curriculum_version_id, subject_id, sort_order) VALUES ($1, $2, $3) RETURNING *',
      [curriculumVersionId, subjectId, sortOrder ?? 1]
    );
    res.status(201).json(result.rows[0]);
  } catch (err: any) {
    if (err?.code === '23505') {
      return res
        .status(409)
        .json({ error: 'This subject is already in the selected curriculum version' });
    }
    throw err;
  }
};

export const updateCurriculumVersionSubject = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const { curriculumVersionId, subjectId, sortOrder } = req.body as CurriculumVersionSubject;

  if (!curriculumVersionId || !subjectId) {
    return res.status(400).json({ error: 'curriculumVersionId and subjectId required' });
  }

  try {
    const result = await pool.query(
      `UPDATE curriculum_version_subjects
       SET curriculum_version_id = $1,
           subject_id = $2,
           sort_order = $3
       WHERE id = $4
       RETURNING *`,
      [curriculumVersionId, subjectId, sortOrder ?? 1, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err: any) {
    if (err?.code === '23505') {
      return res
        .status(409)
        .json({ error: 'This subject is already in the selected curriculum version' });
    }
    throw err;
  }
};

export const deleteCurriculumVersionSubject = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const result = await pool.query(
    'DELETE FROM curriculum_version_subjects WHERE id = $1 RETURNING *',
    [id]
  );
  if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
  res.json({ success: true });
};


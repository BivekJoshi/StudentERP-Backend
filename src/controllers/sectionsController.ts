import { Request, Response } from 'express';
import pool from '../db';
import { Section } from '../models/section';

export const listSections = async (_req: Request, res: Response) => {
  const result = await pool.query('SELECT * FROM sections ORDER BY id');
  res.json(result.rows);
};

export const getSection = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const result = await pool.query('SELECT * FROM sections WHERE id = $1', [id]);
  if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
  res.json(result.rows[0]);
};

export const createSection = async (req: Request, res: Response) => {
  const { classId, sectionName, capacity } = req.body as Section;
  if (!classId || !sectionName || !capacity) {
    return res.status(400).json({ error: 'classId, sectionName and capacity required' });
  }

  try {
    const result = await pool.query(
      'INSERT INTO sections (class_id, section_name, capacity) VALUES ($1, $2, $3) RETURNING *',
      [classId, sectionName, capacity]
    );
    res.status(201).json(result.rows[0]);
  } catch (err: any) {
    if (err?.code === '23505') return res.status(409).json({ error: 'Section already exists for this class' });
    throw err;
  }
};

export const updateSection = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const { classId, sectionName, capacity } = req.body as Section;

  if (!classId || !sectionName || !capacity) {
    return res.status(400).json({ error: 'classId, sectionName and capacity required' });
  }

  try {
    const result = await pool.query(
      'UPDATE sections SET class_id = $1, section_name = $2, capacity = $3 WHERE id = $4 RETURNING *',
      [classId, sectionName, capacity, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err: any) {
    if (err?.code === '23505') return res.status(409).json({ error: 'Section already exists for this class' });
    throw err;
  }
};

export const deleteSection = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const result = await pool.query('DELETE FROM sections WHERE id = $1 RETURNING *', [id]);
  if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
  res.json({ success: true });
};

export const listSectionsByClass = async (req: Request, res: Response) => {
  const classId = Number(req.params.classId);
  const result = await pool.query('SELECT * FROM sections WHERE class_id = $1 ORDER BY section_name', [classId]);
  res.json(result.rows);
};


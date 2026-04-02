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

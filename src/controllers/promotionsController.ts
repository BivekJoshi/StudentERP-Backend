import { Request, Response } from 'express';
import pool from '../db';

type EnrollmentStatus = 'Enrolled' | 'Promoted' | 'Failed' | string;

type PromotionOutcome = 'Promoted' | 'Failed';

function parsePositiveInt(value: unknown): number | undefined {
  const n = typeof value === 'string' ? Number(value) : (value as number);
  if (!Number.isFinite(n)) return undefined;
  if (!Number.isInteger(n)) return undefined;
  if (n <= 0) return undefined;
  return n;
}

function makeHttpError(message: string, status: number) {
  return Object.assign(new Error(message), { status });
}

export const promoteSingle = async (req: Request, res: Response) => {
  const {
    studentId,
    fromAcademicYearId,
    fromClassId,
    toAcademicYearId,
    toClassId,
    outcome,
    promotedSectionId,
    failedSectionId,
    failedClassId,
    rollNumber,
    updateSourceStatus,
    setActiveAcademicYear,
  } = req.body as {
    studentId: number;
    fromAcademicYearId: number;
    fromClassId: number;
    toAcademicYearId: number;
    toClassId: number;
    outcome?: PromotionOutcome;
    promotedSectionId?: number;
    failedSectionId?: number;
    failedClassId?: number;
    rollNumber?: number;
    updateSourceStatus?: boolean;
    setActiveAcademicYear?: boolean;
  };

  const chosenOutcome: PromotionOutcome = outcome ?? 'Promoted';
  const sourceStatus: EnrollmentStatus = chosenOutcome; // for old record archive

  const sStudentId = parsePositiveInt(studentId);
  const sFromAcademicYearId = parsePositiveInt(fromAcademicYearId);
  const sFromClassId = parsePositiveInt(fromClassId);
  const sToAcademicYearId = parsePositiveInt(toAcademicYearId);
  const sToClassId = parsePositiveInt(toClassId);

  if (!sStudentId || !sFromAcademicYearId || !sFromClassId || !sToAcademicYearId || !sToClassId) {
    return res.status(400).json({
      error:
        'studentId, fromAcademicYearId, fromClassId, toAcademicYearId and toClassId are required',
    });
  }

  const shouldUpdateSourceStatus = updateSourceStatus ?? true;
  const shouldSetActiveAcademicYear = setActiveAcademicYear ?? false;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const source = await client.query(
      `SELECT *
       FROM enrollments
       WHERE student_id = $1
         AND academic_year_id = $2
         AND class_id = $3
       LIMIT 1`,
      [sStudentId, sFromAcademicYearId, sFromClassId]
    );

    if (source.rows.length === 0) throw makeHttpError('Source enrollment not found', 404);

    const sourceRow = source.rows[0] as any;
    const sourceSectionId = sourceRow.section_id as number;
    const sourceRollNumber = sourceRow.roll_number as number;

    const destinationClassId = chosenOutcome === 'Failed' ? failedClassId ?? sFromClassId : sToClassId;
    const destinationSectionId =
      chosenOutcome === 'Failed'
        ? failedSectionId ?? sourceSectionId
        : promotedSectionId ?? (destinationClassId === sFromClassId ? sourceSectionId : undefined);

    if (!destinationSectionId) {
      throw makeHttpError('promotedSectionId is required when promoting to a different class', 400);
    }

    const destinationRollNumber = rollNumber ?? sourceRollNumber;

    const destination = await client.query(
      `INSERT INTO enrollments
        (student_id, academic_year_id, class_id, section_id, roll_number, status)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (student_id, academic_year_id)
       DO UPDATE SET
         class_id = EXCLUDED.class_id,
         section_id = EXCLUDED.section_id,
         roll_number = EXCLUDED.roll_number,
         status = EXCLUDED.status
       RETURNING *`,
      [
        sStudentId,
        sToAcademicYearId,
        destinationClassId,
        destinationSectionId,
        destinationRollNumber,
        'Enrolled', // destination enrollment is new timeline state
      ]
    );

    if (shouldUpdateSourceStatus) {
      await client.query(
        'UPDATE enrollments SET status = $1 WHERE id = $2',
        [sourceStatus, sourceRow.id]
      );
    }

    if (shouldSetActiveAcademicYear) {
      await client.query('UPDATE academic_years SET is_active = FALSE');
      await client.query('UPDATE academic_years SET is_active = TRUE WHERE id = $1', [sToAcademicYearId]);
    }

    await client.query('COMMIT');

    res.status(200).json({
      outcome: chosenOutcome,
      sourceEnrollment: sourceRow,
      destinationEnrollment: destination.rows[0],
    });
  } catch (err: any) {
    await client.query('ROLLBACK').catch(() => undefined);
    const status = err?.status || 500;
    res.status(status).json({ error: err?.message || 'Internal Server Error' });
  } finally {
    client.release();
  }
};

export const promoteBulk = async (req: Request, res: Response) => {
  const {
    fromAcademicYearId,
    fromClassId,
    toAcademicYearId,
    toClassId,
    failedStudentIds,
    promotedSectionId,
    failedSectionId,
    failedClassId,
    updateSourceStatus,
    setActiveAcademicYear,
    onlyUnpromoted,
  } = req.body as {
    fromAcademicYearId: number;
    fromClassId: number;
    toAcademicYearId: number;
    toClassId: number;
    failedStudentIds?: number[];
    promotedSectionId?: number;
    failedSectionId?: number;
    failedClassId?: number;
    updateSourceStatus?: boolean;
    setActiveAcademicYear?: boolean;
    onlyUnpromoted?: boolean;
  };

  const sFromAcademicYearId = parsePositiveInt(fromAcademicYearId);
  const sFromClassId = parsePositiveInt(fromClassId);
  const sToAcademicYearId = parsePositiveInt(toAcademicYearId);
  const sToClassId = parsePositiveInt(toClassId);

  if (!sFromAcademicYearId || !sFromClassId || !sToAcademicYearId || !sToClassId) {
    return res.status(400).json({
      error: 'fromAcademicYearId, fromClassId, toAcademicYearId and toClassId are required',
    });
  }

  const failedSet = new Set((failedStudentIds ?? []).map((x) => Number(x)));
  const shouldUpdateSourceStatus = updateSourceStatus ?? true;
  const shouldSetActiveAcademicYear = setActiveAcademicYear ?? false;
  const shouldOnlyUnpromoted = onlyUnpromoted ?? true;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const sourceQuery = shouldOnlyUnpromoted
      ? `SELECT *
         FROM enrollments
         WHERE academic_year_id = $1
           AND class_id = $2
           AND status = 'Enrolled'`
      : `SELECT *
         FROM enrollments
         WHERE academic_year_id = $1
           AND class_id = $2`;

    const sourceResult = await client.query(sourceQuery, [sFromAcademicYearId, sFromClassId]);
    const sources: any[] = sourceResult.rows;

    if (sources.length === 0) {
      await client.query('COMMIT');
      return res.json({ insertedCount: 0, totalSource: 0, promoted: 0, failed: 0 });
    }

    // If destination class differs, promotions must have a valid destination section.
    if (sToClassId !== sFromClassId && !promotedSectionId) throw makeHttpError('promotedSectionId is required when class changes', 400);

    const destinationSectionForPromoted = promotedSectionId;

    let promoted = 0;
    let failed = 0;
    let insertedCount = 0;

    for (const sourceRow of sources) {
      const studentId = sourceRow.student_id as number;

      const isFailed = failedSet.has(studentId);
      const chosenOutcome: PromotionOutcome = isFailed ? 'Failed' : 'Promoted';

      const destinationClassId = isFailed ? (failedClassId ?? sFromClassId) : sToClassId;
      const destinationSectionId = isFailed
        ? failedSectionId ?? sourceRow.section_id
        : destinationSectionForPromoted ?? sourceRow.section_id;

      if (!destinationSectionId) {
        throw makeHttpError('Destination section could not be determined for some student(s)', 400);
      }

      const destinationRollNumber = sourceRow.roll_number as number;

      await client.query(
        `INSERT INTO enrollments
          (student_id, academic_year_id, class_id, section_id, roll_number, status)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (student_id, academic_year_id)
         DO UPDATE SET
           class_id = EXCLUDED.class_id,
           section_id = EXCLUDED.section_id,
           roll_number = EXCLUDED.roll_number,
           status = EXCLUDED.status`,
        [
          studentId,
          sToAcademicYearId,
          destinationClassId,
          destinationSectionId,
          destinationRollNumber,
          'Enrolled',
        ]
      );

      insertedCount += 1;

      if (chosenOutcome === 'Failed') failed += 1;
      else promoted += 1;

      if (shouldUpdateSourceStatus) {
        await client.query('UPDATE enrollments SET status = $1 WHERE id = $2', [chosenOutcome, sourceRow.id]);
      }
    }

    if (shouldSetActiveAcademicYear) {
      await client.query('UPDATE academic_years SET is_active = FALSE');
      await client.query('UPDATE academic_years SET is_active = TRUE WHERE id = $1', [sToAcademicYearId]);
    }

    await client.query('COMMIT');

    res.status(200).json({
      totalSource: sources.length,
      insertedCount,
      promoted,
      failed,
    });
  } catch (err: any) {
    await client.query('ROLLBACK').catch(() => undefined);
    const status = err?.status || 500;
    res.status(status).json({ error: err?.message || 'Internal Server Error' });
  } finally {
    client.release();
  }
};


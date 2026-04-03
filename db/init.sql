-- Run this file to create the school's database schema.

-- Students (keep current columns for compatibility with existing CRUD code)
CREATE TABLE IF NOT EXISTS students (
  id SERIAL PRIMARY KEY,
  age INT,

  -- Extended metadata (nullable so existing inserts keep working)
  first_name TEXT,
  last_name TEXT,
  date_of_birth DATE,
  gender TEXT,
  contact_info JSONB,
  parent_contact_no TEXT,
  admission_date DATE,
  current_status TEXT
);

-- If an older schema exists (name/email), drop them as requested.
ALTER TABLE students DROP CONSTRAINT IF EXISTS students_email_key;
ALTER TABLE students DROP COLUMN IF EXISTS name;
ALTER TABLE students DROP COLUMN IF EXISTS email;

ALTER TABLE students ADD COLUMN IF NOT EXISTS first_name TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS last_name TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS date_of_birth DATE;
ALTER TABLE students ADD COLUMN IF NOT EXISTS gender TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS contact_info JSONB;
ALTER TABLE students ADD COLUMN IF NOT EXISTS parent_contact_no TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS admission_date DATE;
ALTER TABLE students ADD COLUMN IF NOT EXISTS current_status TEXT;

-- Academic metadata
CREATE TABLE IF NOT EXISTS academic_years (
  id SERIAL PRIMARY KEY,
  year_name TEXT NOT NULL UNIQUE, -- e.g. "2026"
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT FALSE
);

-- Ensure only one academic year can be active at a time.
-- If there are multiple active rows (old data), keep the smallest id active and set the rest to false.
WITH active AS (
  SELECT id, row_number() OVER (ORDER BY id) AS rn
  FROM academic_years
  WHERE is_active = true
)
UPDATE academic_years a
SET is_active = false
FROM active
WHERE a.id = active.id
  AND active.rn <> 1;

CREATE UNIQUE INDEX IF NOT EXISTS academic_years_single_active_idx
  ON academic_years (is_active)
  WHERE is_active = true;

CREATE OR REPLACE FUNCTION enforce_single_active_academic_year()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.is_active THEN
    UPDATE academic_years SET is_active = false WHERE is_active = true;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS academic_years_single_active_trg ON academic_years;
CREATE TRIGGER academic_years_single_active_trg
BEFORE INSERT OR UPDATE OF is_active ON academic_years
FOR EACH ROW
EXECUTE FUNCTION enforce_single_active_academic_year();

-- School classes (e.g. Grade 10)
CREATE TABLE IF NOT EXISTS classes (
  id SERIAL PRIMARY KEY,
  class_name TEXT NOT NULL UNIQUE,
  base_tuition_fee NUMERIC(12,2) NOT NULL DEFAULT 0
);

-- Sections within a class (e.g. Grade 10, Section A)
CREATE TABLE IF NOT EXISTS sections (
  id SERIAL PRIMARY KEY,
  class_id INT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  section_name TEXT NOT NULL,
  capacity INT NOT NULL CHECK (capacity > 0),
  UNIQUE (class_id, section_name)
);

-- Bridge: Enrollment (one record per student per academic year)
CREATE TABLE IF NOT EXISTS enrollments (
  id SERIAL PRIMARY KEY,
  student_id INT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  academic_year_id INT NOT NULL REFERENCES academic_years(id) ON DELETE RESTRICT,
  class_id INT NOT NULL REFERENCES classes(id) ON DELETE RESTRICT,
  section_id INT NOT NULL REFERENCES sections(id) ON DELETE RESTRICT,

  roll_number INT NOT NULL CHECK (roll_number > 0),
  status TEXT NOT NULL DEFAULT 'Enrolled'
);

CREATE UNIQUE INDEX IF NOT EXISTS enrollments_student_year_uq
  ON enrollments(student_id, academic_year_id);

-- Fee management
CREATE TABLE IF NOT EXISTS fee_structures (
  id SERIAL PRIMARY KEY,
  academic_year_id INT NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
  class_id INT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  fee_type TEXT NOT NULL, -- Tuition, Bus, Lab, ...
  amount NUMERIC(12,2) NOT NULL CHECK (amount >= 0),
  UNIQUE (academic_year_id, class_id, fee_type)
);

CREATE TABLE IF NOT EXISTS invoices (
  id SERIAL PRIMARY KEY,
  student_id INT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  academic_year_id INT NOT NULL REFERENCES academic_years(id) ON DELETE RESTRICT,

  total_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  paid_amount NUMERIC(12,2) NOT NULL DEFAULT 0,

  status TEXT NOT NULL DEFAULT 'Unpaid', -- Paid, Partial, Unpaid
  issued_date DATE NOT NULL DEFAULT CURRENT_DATE
);

CREATE TABLE IF NOT EXISTS invoice_items (
  id SERIAL PRIMARY KEY,
  invoice_id INT NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,

  fee_structure_id INT REFERENCES fee_structures(id) ON DELETE SET NULL,
  fee_type TEXT NOT NULL,
  amount NUMERIC(12,2) NOT NULL CHECK (amount >= 0)
);

-- Academic results
CREATE TABLE IF NOT EXISTS subjects (
  id SERIAL PRIMARY KEY,
  subject_name TEXT NOT NULL,
  description TEXT,
  teaching_methods JSONB,
  class_id INT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  UNIQUE (class_id, subject_name)
);

-- Backfill columns for existing DBs (safe when tables already exist)
ALTER TABLE subjects ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE subjects ADD COLUMN IF NOT EXISTS teaching_methods JSONB;

CREATE TABLE IF NOT EXISTS exam_terms (
  id SERIAL PRIMARY KEY,
  academic_year_id INT NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
  term_name TEXT NOT NULL, -- First Term, Final, ...
  UNIQUE (academic_year_id, term_name)
);

-- Curriculum versioning (curriculum changes by academic year, history is kept)
-- One version per (academic_year, class), and each version links to the subjects used in that year.
CREATE TABLE IF NOT EXISTS curriculum_versions (
  id SERIAL PRIMARY KEY,
  academic_year_id INT NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
  class_id INT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,

  version_name TEXT NOT NULL, -- e.g. "2026 Curriculum"
  description TEXT,

  UNIQUE (academic_year_id, class_id, version_name)
);

CREATE TABLE IF NOT EXISTS curriculum_version_subjects (
  id SERIAL PRIMARY KEY,
  curriculum_version_id INT NOT NULL REFERENCES curriculum_versions(id) ON DELETE CASCADE,
  subject_id INT NOT NULL REFERENCES subjects(id) ON DELETE RESTRICT,

  sort_order INT NOT NULL DEFAULT 1,
  UNIQUE (curriculum_version_id, subject_id)
);

CREATE TABLE IF NOT EXISTS grade_reports (
  id SERIAL PRIMARY KEY,
  enrollment_id INT NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
  exam_term_id INT NOT NULL REFERENCES exam_terms(id) ON DELETE CASCADE,

  gpa NUMERIC(4,2),
  remarks TEXT,

  UNIQUE (enrollment_id, exam_term_id)
);

-- Link each grade report to the curriculum version used for that academic year.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'grade_reports' AND column_name = 'curriculum_version_id'
  ) THEN
    ALTER TABLE grade_reports ADD COLUMN curriculum_version_id INT;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints tc
    WHERE tc.table_name = 'grade_reports'
      AND tc.constraint_name = 'grade_reports_curriculum_version_id_fkey'
      AND tc.constraint_type = 'FOREIGN KEY'
  ) THEN
    ALTER TABLE grade_reports
    ADD CONSTRAINT grade_reports_curriculum_version_id_fkey
    FOREIGN KEY (curriculum_version_id)
    REFERENCES curriculum_versions(id)
    ON DELETE RESTRICT;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS grade_report_marks (
  id SERIAL PRIMARY KEY,
  grade_report_id INT NOT NULL REFERENCES grade_reports(id) ON DELETE CASCADE,
  subject_id INT NOT NULL REFERENCES subjects(id) ON DELETE RESTRICT,

  obtained_marks NUMERIC(6,2) NOT NULL CHECK (obtained_marks >= 0),
  total_marks NUMERIC(6,2) NOT NULL CHECK (total_marks > 0),

  UNIQUE (grade_report_id, subject_id)
);

-- Useful indexes for reporting
CREATE INDEX IF NOT EXISTS enrollments_student_year_idx ON enrollments(student_id, academic_year_id);
CREATE INDEX IF NOT EXISTS invoices_student_year_idx ON invoices(student_id, academic_year_id);
CREATE INDEX IF NOT EXISTS grade_reports_term_idx ON grade_reports(exam_term_id);

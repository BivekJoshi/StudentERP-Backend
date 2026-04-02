export interface CurriculumVersion {
  id?: number;
  academicYearId: number;
  classId: number;
  versionName: string; // e.g. "2026 Curriculum"
  description?: string;
}


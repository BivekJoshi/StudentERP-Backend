export interface GradeReport {
  id?: number;
  enrollmentId: number;
  examTermId: number;

  // Helps keep history if curriculum/subjects list changes across academic years
  curriculumVersionId?: number;

  gpa?: number;
  remarks?: string;
}


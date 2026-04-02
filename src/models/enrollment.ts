export type EnrollmentStatus = 'Enrolled' | 'Promoted' | 'Failed' | string;

export interface Enrollment {
  id?: number;
  studentId: number;
  academicYearId: number;
  classId: number;
  sectionId: number;
  rollNumber: number;
  status?: EnrollmentStatus;
}


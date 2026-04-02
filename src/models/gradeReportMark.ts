export interface GradeReportMark {
  id?: number;
  gradeReportId: number;
  subjectId: number;

  obtainedMarks: number;
  totalMarks: number;
}


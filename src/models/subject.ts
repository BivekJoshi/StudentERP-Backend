export interface Subject {
  id?: number;
  subjectName: string;
  classId: number;

  description?: string;

  // Flexible: can store strings/objects like ["lecture", "lab"] or [{"name":"lab","weeks":4}]
  teachingMethods?: any;
}


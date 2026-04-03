export interface AcademicYear {
  id?: number;
  yearName: string; // e.g. "2026"
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  // Exactly one academic year can be active at a time (enforced in DB).
  isActive?: boolean;
}


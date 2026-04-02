export interface Student {
  id?: number;

  firstName: string;
  lastName: string;
  age?: number;
  dateOfBirth?: string; // Use ISO date string (YYYY-MM-DD)
  gender?: string;
  contactInfo?: Record<string, unknown>;
  parentContactNo?: string;
  admissionDate?: string; // ISO date string
  currentStatus?: string; // Active/Graduated/Left, etc.
}

export interface Student {
  id?: number;

  // Existing fields used by your current CRUD controller
  name: string;
  email: string;
  age?: number;

  // Extended metadata (from your design). Kept optional so current routes work unchanged.
  firstName?: string;
  lastName?: string;
  dateOfBirth?: string; // Use ISO date string (YYYY-MM-DD)
  gender?: string;
  contactInfo?: Record<string, unknown>;
  admissionDate?: string; // ISO date string
  currentStatus?: string; // Active/Graduated/Left, etc.
}

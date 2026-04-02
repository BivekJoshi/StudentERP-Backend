export interface FeeStructure {
  id?: number;
  academicYearId: number;
  classId: number;
  feeType: string; // Tuition, Bus, Lab, ...
  amount: number;
}


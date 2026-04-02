export type InvoiceStatus = 'Paid' | 'Partial' | 'Unpaid' | string;

export interface Invoice {
  id?: number;
  studentId: number;
  academicYearId: number;

  totalAmount: number;
  paidAmount: number;
  status?: InvoiceStatus;
  issuedDate?: string; // YYYY-MM-DD
}


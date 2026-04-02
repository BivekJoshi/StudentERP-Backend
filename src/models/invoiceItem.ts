export interface InvoiceItem {
  id?: number;
  invoiceId: number;

  // Optional reference to the fee structure (snapshot)
  feeStructureId?: number;

  feeType: string; // Tuition, Bus, Lab, ...
  amount: number;
}


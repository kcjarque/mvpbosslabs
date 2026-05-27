export type Role = "owner" | "sales" | "ar";

export type Customer = {
  id: string;
  name: string;
  contactEmail?: string;
  notificationEmail?: string;
  notificationPhone?: string;
  defaultThresholdPercent: number;
};

export type POStatus = "active" | "consumed" | "closed";

export type PODocument = {
  filename: string;
  mimeType: string;
  size: number;
  dataUrl: string;
  uploadedAt: string;
};

export type PurchaseOrder = {
  id: string;
  customerId: string;
  poNumber: string;
  dateReceived: string;
  status: POStatus;
  notes?: string;
  document?: PODocument | null;
};

export type POLine = {
  id: string;
  poId: string;
  materialName: string;
  unit: string;
  totalOrderedVolume: number;
  unitPrice: number;
  consumptionThresholdPercent: number;
  alertedAt?: string | null;
};

export type DRStatus = "delivered" | "invoiced";

export type DeliveryReceipt = {
  id: string;
  drNumber: string;
  drDate: string;
  poLineId: string;
  deliveredVolume: number;
  unitPriceSnapshot: number;
  status: DRStatus;
  invoiceId?: string | null;
  notes?: string;
  driver?: string;
  truck?: string;
};

export type InvoiceStatus = "issued" | "paid";

export type Invoice = {
  id: string;
  invoiceNumber: string;
  invoiceDate: string;
  customerId: string;
  status: InvoiceStatus;
  paidDate?: string;
  notes?: string;
};

export type LineConsumption = {
  poLineId: string;
  totalOrdered: number;
  totalDelivered: number;
  remaining: number;
  consumptionPercent: number;
  thresholdPercent: number;
  isOverThreshold: boolean;
  alertedAt?: string | null;
};

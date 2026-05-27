import type {
  Customer,
  DeliveryReceipt,
  Invoice,
  POLine,
  PurchaseOrder,
} from "./types";

export type SeedData = {
  customers: Customer[];
  pos: PurchaseOrder[];
  lines: POLine[];
  drs: DeliveryReceipt[];
  invoices: Invoice[];
};

export const seed: SeedData = {
  customers: [
    {
      id: "cust-1",
      name: "Aragon Construction Corp.",
      contactEmail: "purchasing@aragon-cc.ph",
      notificationEmail: "alerts@aragon-cc.ph",
      notificationPhone: "+639171234567",
      defaultThresholdPercent: 85,
    },
    {
      id: "cust-2",
      name: "Bayanihan Builders Inc.",
      contactEmail: "ops@bayanihan-builders.ph",
      notificationEmail: "alerts@bayanihan-builders.ph",
      notificationPhone: "+639179876543",
      defaultThresholdPercent: 80,
    },
    {
      id: "cust-3",
      name: "Cordillera Heavy Works",
      contactEmail: "po@cordillera-hw.ph",
      notificationEmail: "site@cordillera-hw.ph",
      notificationPhone: "+639175551212",
      defaultThresholdPercent: 90,
    },
  ],
  pos: [
    {
      id: "po-1",
      customerId: "cust-1",
      poNumber: "ARG-2026-0014",
      dateReceived: "2026-03-12",
      status: "active",
      notes: "Phase 2 — North Tower foundation works",
    },
    {
      id: "po-2",
      customerId: "cust-2",
      poNumber: "BBI-PO-7781",
      dateReceived: "2026-04-02",
      status: "active",
    },
    {
      id: "po-3",
      customerId: "cust-3",
      poNumber: "CHW-2026-021",
      dateReceived: "2026-04-18",
      status: "active",
      notes: "Bridge abutments — Sitio Lipan",
    },
  ],
  lines: [
    {
      id: "line-1",
      poId: "po-1",
      materialName: "Ready-mix concrete (3000 psi)",
      unit: "cu.m",
      totalOrderedVolume: 500,
      unitPrice: 4850,
      consumptionThresholdPercent: 85,
    },
    {
      id: "line-2",
      poId: "po-1",
      materialName: "Ready-mix concrete (4000 psi)",
      unit: "cu.m",
      totalOrderedVolume: 200,
      unitPrice: 5400,
      consumptionThresholdPercent: 85,
    },
    {
      id: "line-3",
      poId: "po-2",
      materialName: "Ready-mix concrete (3500 psi)",
      unit: "cu.m",
      totalOrderedVolume: 300,
      unitPrice: 5120,
      consumptionThresholdPercent: 80,
    },
    {
      id: "line-4",
      poId: "po-3",
      materialName: "Ready-mix concrete (4500 psi)",
      unit: "cu.m",
      totalOrderedVolume: 800,
      unitPrice: 5780,
      consumptionThresholdPercent: 90,
    },
  ],
  drs: [
    // line-1: 500 cu.m ordered, ~78% consumed → just under threshold
    { id: "dr-1", drNumber: "DR-100001", drDate: "2026-03-18", poLineId: "line-1", deliveredVolume: 60, unitPriceSnapshot: 4850, status: "invoiced", invoiceId: "inv-1", driver: "R. Mendoza", truck: "PFK-2231" },
    { id: "dr-2", drNumber: "DR-100007", drDate: "2026-03-22", poLineId: "line-1", deliveredVolume: 50, unitPriceSnapshot: 4850, status: "invoiced", invoiceId: "inv-1", driver: "A. Santos", truck: "PFK-2231" },
    { id: "dr-3", drNumber: "DR-100015", drDate: "2026-04-01", poLineId: "line-1", deliveredVolume: 80, unitPriceSnapshot: 4850, status: "invoiced", invoiceId: "inv-2", driver: "R. Mendoza", truck: "PFK-1108" },
    { id: "dr-4", drNumber: "DR-100022", drDate: "2026-04-12", poLineId: "line-1", deliveredVolume: 90, unitPriceSnapshot: 4850, status: "delivered", invoiceId: null, driver: "A. Santos", truck: "PFK-1108" },
    { id: "dr-5", drNumber: "DR-100031", drDate: "2026-04-25", poLineId: "line-1", deliveredVolume: 60, unitPriceSnapshot: 4850, status: "delivered", invoiceId: null, driver: "M. dela Cruz", truck: "PFK-2231" },
    { id: "dr-6", drNumber: "DR-100044", drDate: "2026-05-10", poLineId: "line-1", deliveredVolume: 50, unitPriceSnapshot: 4850, status: "delivered", invoiceId: null, driver: "R. Mendoza", truck: "PFK-2231" },

    // line-2: 200 ordered, 30 delivered = 15%
    { id: "dr-7", drNumber: "DR-100050", drDate: "2026-05-12", poLineId: "line-2", deliveredVolume: 30, unitPriceSnapshot: 5400, status: "delivered", invoiceId: null, driver: "A. Santos", truck: "PFK-1108" },

    // line-3: 300 ordered, 255 delivered = 85% → ABOVE threshold (80%), unalerted
    { id: "dr-8", drNumber: "DR-100008", drDate: "2026-04-08", poLineId: "line-3", deliveredVolume: 75, unitPriceSnapshot: 5120, status: "invoiced", invoiceId: "inv-3" },
    { id: "dr-9", drNumber: "DR-100020", drDate: "2026-04-19", poLineId: "line-3", deliveredVolume: 90, unitPriceSnapshot: 5120, status: "invoiced", invoiceId: "inv-3" },
    { id: "dr-10", drNumber: "DR-100033", drDate: "2026-05-02", poLineId: "line-3", deliveredVolume: 90, unitPriceSnapshot: 5120, status: "delivered", invoiceId: null },

    // line-4: 800 ordered, 220 delivered = 27.5%
    { id: "dr-11", drNumber: "DR-100024", drDate: "2026-04-22", poLineId: "line-4", deliveredVolume: 120, unitPriceSnapshot: 5780, status: "invoiced", invoiceId: "inv-4" },
    { id: "dr-12", drNumber: "DR-100040", drDate: "2026-05-08", poLineId: "line-4", deliveredVolume: 100, unitPriceSnapshot: 5780, status: "delivered", invoiceId: null },
  ],
  invoices: [
    { id: "inv-1", invoiceNumber: "SI-20260330", invoiceDate: "2026-03-30", customerId: "cust-1", status: "paid", paidDate: "2026-04-25" },
    { id: "inv-2", invoiceNumber: "SI-20260408", invoiceDate: "2026-04-08", customerId: "cust-1", status: "issued" },
    { id: "inv-3", invoiceNumber: "SI-20260425", invoiceDate: "2026-04-25", customerId: "cust-2", status: "issued" },
    { id: "inv-4", invoiceNumber: "SI-20260430", invoiceDate: "2026-04-30", customerId: "cust-3", status: "issued" },
  ],
};

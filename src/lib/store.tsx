"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type {
  Customer,
  DeliveryReceipt,
  Invoice,
  LineConsumption,
  PODocument,
  POLine,
  PurchaseOrder,
  Role,
} from "./types";
import { seed } from "./seed";
import { lineValue } from "./format";

const STORAGE_KEY = "po-tracker-state-v1";
const ROLE_KEY = "po-tracker-role-v1";

type State = {
  customers: Customer[];
  pos: PurchaseOrder[];
  lines: POLine[];
  drs: DeliveryReceipt[];
  invoices: Invoice[];
};

type DRDraft = {
  drNumber: string;
  drDate: string;
  poLineId: string;
  deliveredVolume: number;
  driver?: string;
  truck?: string;
  notes?: string;
};

type InvoiceDraft = {
  invoiceNumber: string;
  invoiceDate: string;
  customerId: string;
  drIds: string[];
};

type PORequestDraft = {
  customer:
    | { kind: "existing"; id: string }
    | {
        kind: "new";
        name: string;
        contactEmail?: string;
        notificationEmail?: string;
        notificationPhone?: string;
        defaultThresholdPercent?: number;
      };
  poNumber: string;
  dateReceived: string;
  notes?: string;
  document?: PODocument | null;
  lines: Array<{
    materialName: string;
    unit?: string;
    totalOrderedVolume: number;
    unitPrice: number;
    consumptionThresholdPercent: number;
  }>;
};

type Ctx = State & {
  role: Role;
  setRole: (r: Role) => void;
  reset: () => void;

  addDR: (draft: DRDraft) => DeliveryReceipt;
  createInvoice: (draft: InvoiceDraft) => Invoice;
  createPORequest: (draft: PORequestDraft) => {
    customer: Customer;
    po: PurchaseOrder;
    lines: POLine[];
  };
  setPODocument: (poId: string, document: PODocument | null) => void;
  markInvoicePaid: (invoiceId: string) => void;
  unlinkDRsFromInvoice: (invoiceId: string) => void;
  acknowledgeAlert: (lineId: string) => void;

  drValue: (dr: DeliveryReceipt) => number;
  invoiceTotal: (invoiceId: string) => number;
  consumptionForLine: (lineId: string) => LineConsumption;
  customerById: (id: string) => Customer | undefined;
  poById: (id: string) => PurchaseOrder | undefined;
  lineById: (id: string) => POLine | undefined;
  invoiceById: (id: string) => Invoice | undefined;
  linesForPO: (poId: string) => POLine[];
  drsForLine: (lineId: string) => DeliveryReceipt[];
  drsForInvoice: (invoiceId: string) => DeliveryReceipt[];
  uninvoicedDRsForCustomer: (customerId: string) => DeliveryReceipt[];
  customerOfLine: (lineId: string) => Customer | undefined;
};

const StoreContext = createContext<Ctx | null>(null);

function loadState(): State {
  if (typeof window === "undefined") return cloneSeed();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneSeed();
    return JSON.parse(raw) as State;
  } catch {
    return cloneSeed();
  }
}

function loadRole(): Role {
  if (typeof window === "undefined") return "owner";
  const raw = window.localStorage.getItem(ROLE_KEY);
  if (raw === "owner" || raw === "sales" || raw === "ar") return raw;
  return "owner";
}

function cloneSeed(): State {
  return JSON.parse(JSON.stringify(seed)) as State;
}

function newId(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(() => cloneSeed());
  const [role, setRoleState] = useState<Role>("owner");
  const [hydrated, setHydrated] = useState(false);

  // Hydrate from localStorage on the client after mount to avoid SSR mismatch.
  useEffect(() => {
    setState(loadState());
    setRoleState(loadRole());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(ROLE_KEY, role);
  }, [role, hydrated]);

  const setRole = useCallback((r: Role) => setRoleState(r), []);

  const reset = useCallback(() => {
    setState(cloneSeed());
  }, []);

  const customerById = useCallback(
    (id: string) => state.customers.find((c) => c.id === id),
    [state.customers]
  );
  const poById = useCallback(
    (id: string) => state.pos.find((p) => p.id === id),
    [state.pos]
  );
  const lineById = useCallback(
    (id: string) => state.lines.find((l) => l.id === id),
    [state.lines]
  );
  const invoiceById = useCallback(
    (id: string) => state.invoices.find((i) => i.id === id),
    [state.invoices]
  );
  const linesForPO = useCallback(
    (poId: string) => state.lines.filter((l) => l.poId === poId),
    [state.lines]
  );
  const drsForLine = useCallback(
    (lineId: string) => state.drs.filter((d) => d.poLineId === lineId),
    [state.drs]
  );
  const drsForInvoice = useCallback(
    (invoiceId: string) => state.drs.filter((d) => d.invoiceId === invoiceId),
    [state.drs]
  );

  const customerOfLine = useCallback(
    (lineId: string) => {
      const line = state.lines.find((l) => l.id === lineId);
      if (!line) return undefined;
      const po = state.pos.find((p) => p.id === line.poId);
      if (!po) return undefined;
      return state.customers.find((c) => c.id === po.customerId);
    },
    [state.lines, state.pos, state.customers]
  );

  const uninvoicedDRsForCustomer = useCallback(
    (customerId: string) => {
      const lineIds = new Set(
        state.lines
          .filter((l) => {
            const po = state.pos.find((p) => p.id === l.poId);
            return po?.customerId === customerId;
          })
          .map((l) => l.id)
      );
      return state.drs.filter(
        (d) => lineIds.has(d.poLineId) && d.status === "delivered" && !d.invoiceId
      );
    },
    [state.lines, state.pos, state.drs]
  );

  const drValue = useCallback(
    (dr: DeliveryReceipt) => lineValue(dr.deliveredVolume, dr.unitPriceSnapshot),
    []
  );

  const invoiceTotal = useCallback(
    (invoiceId: string) =>
      state.drs
        .filter((d) => d.invoiceId === invoiceId)
        .reduce((sum, d) => sum + d.deliveredVolume * d.unitPriceSnapshot, 0),
    [state.drs]
  );

  const consumptionForLine = useCallback(
    (lineId: string): LineConsumption => {
      const line = state.lines.find((l) => l.id === lineId);
      if (!line) {
        return {
          poLineId: lineId,
          totalOrdered: 0,
          totalDelivered: 0,
          remaining: 0,
          consumptionPercent: 0,
          thresholdPercent: 0,
          isOverThreshold: false,
        };
      }
      const totalDelivered = state.drs
        .filter((d) => d.poLineId === lineId)
        .reduce((s, d) => s + d.deliveredVolume, 0);
      const pctNum =
        line.totalOrderedVolume === 0
          ? 0
          : (totalDelivered / line.totalOrderedVolume) * 100;
      return {
        poLineId: lineId,
        totalOrdered: line.totalOrderedVolume,
        totalDelivered,
        remaining: Math.max(line.totalOrderedVolume - totalDelivered, 0),
        consumptionPercent: pctNum,
        thresholdPercent: line.consumptionThresholdPercent,
        isOverThreshold: pctNum >= line.consumptionThresholdPercent,
        alertedAt: line.alertedAt,
      };
    },
    [state.lines, state.drs]
  );

  // ── Actions ────────────────────────────────────────────────────────
  const addDR = useCallback(
    (draft: DRDraft): DeliveryReceipt => {
      const line = state.lines.find((l) => l.id === draft.poLineId);
      if (!line) throw new Error("PO line not found");
      if (draft.deliveredVolume <= 0)
        throw new Error("Delivered volume must be greater than 0");
      const alreadyDelivered = state.drs
        .filter((d) => d.poLineId === draft.poLineId)
        .reduce((s, d) => s + d.deliveredVolume, 0);
      if (alreadyDelivered + draft.deliveredVolume > line.totalOrderedVolume) {
        const remaining = line.totalOrderedVolume - alreadyDelivered;
        throw new Error(
          `Over-delivery blocked: only ${remaining.toFixed(3)} cu.m remaining on this line.`
        );
      }
      const dr: DeliveryReceipt = {
        id: newId("dr"),
        drNumber: draft.drNumber,
        drDate: draft.drDate,
        poLineId: draft.poLineId,
        deliveredVolume: draft.deliveredVolume,
        unitPriceSnapshot: line.unitPrice,
        status: "delivered",
        invoiceId: null,
        driver: draft.driver,
        truck: draft.truck,
        notes: draft.notes,
      };
      setState((s) => ({ ...s, drs: [...s.drs, dr] }));
      return dr;
    },
    [state.lines, state.drs]
  );

  const createInvoice = useCallback(
    (draft: InvoiceDraft): Invoice => {
      if (draft.drIds.length === 0)
        throw new Error("Pick at least one delivery receipt");
      // Validate every DR is uninvoiced, delivered, and belongs to this customer.
      const customerLineIds = new Set(
        state.lines
          .filter((l) => {
            const po = state.pos.find((p) => p.id === l.poId);
            return po?.customerId === draft.customerId;
          })
          .map((l) => l.id)
      );
      for (const drId of draft.drIds) {
        const dr = state.drs.find((d) => d.id === drId);
        if (!dr) throw new Error(`DR ${drId} not found`);
        if (dr.invoiceId)
          throw new Error(`DR ${dr.drNumber} is already on an invoice`);
        if (dr.status !== "delivered")
          throw new Error(`DR ${dr.drNumber} is not in "delivered" status`);
        if (!customerLineIds.has(dr.poLineId))
          throw new Error(
            `DR ${dr.drNumber} does not belong to the selected customer`
          );
      }
      const inv: Invoice = {
        id: newId("inv"),
        invoiceNumber: draft.invoiceNumber,
        invoiceDate: draft.invoiceDate,
        customerId: draft.customerId,
        status: "issued",
      };
      setState((s) => ({
        ...s,
        invoices: [...s.invoices, inv],
        drs: s.drs.map((d) =>
          draft.drIds.includes(d.id)
            ? { ...d, invoiceId: inv.id, status: "invoiced" as const }
            : d
        ),
      }));
      return inv;
    },
    [state.lines, state.pos, state.drs]
  );

  const createPORequest = useCallback(
    (draft: PORequestDraft) => {
      if (!draft.poNumber.trim()) throw new Error("PO number is required");
      if (!draft.dateReceived) throw new Error("Date received is required");
      if (draft.lines.length === 0)
        throw new Error("Add at least one PO line");
      for (const [i, l] of draft.lines.entries()) {
        if (!l.materialName.trim())
          throw new Error(`Line ${i + 1}: material name is required`);
        if (!(l.totalOrderedVolume > 0))
          throw new Error(`Line ${i + 1}: ordered volume must be > 0`);
        if (!(l.unitPrice >= 0))
          throw new Error(`Line ${i + 1}: unit price must be ≥ 0`);
        if (
          !(
            l.consumptionThresholdPercent >= 1 &&
            l.consumptionThresholdPercent <= 100
          )
        )
          throw new Error(`Line ${i + 1}: threshold must be between 1 and 100`);
      }

      // Resolve customer (existing or new)
      let customer: Customer;
      if (draft.customer.kind === "existing") {
        const existingId = draft.customer.id;
        const found = state.customers.find((c) => c.id === existingId);
        if (!found) throw new Error("Selected customer not found");
        customer = found;
      } else {
        const name = draft.customer.name.trim();
        if (!name) throw new Error("New customer name is required");
        if (
          state.customers.some(
            (c) => c.name.toLowerCase() === name.toLowerCase()
          )
        )
          throw new Error(
            `Customer "${name}" already exists — pick them from the dropdown instead.`
          );
        customer = {
          id: newId("cust"),
          name,
          contactEmail: draft.customer.contactEmail,
          notificationEmail: draft.customer.notificationEmail,
          notificationPhone: draft.customer.notificationPhone,
          defaultThresholdPercent:
            draft.customer.defaultThresholdPercent ?? 85,
        };
      }

      // PO number must be unique per customer
      if (
        state.pos.some(
          (p) =>
            p.customerId === customer.id &&
            p.poNumber.toLowerCase() === draft.poNumber.trim().toLowerCase()
        )
      ) {
        throw new Error(
          `PO ${draft.poNumber} already exists for this customer.`
        );
      }

      const po: PurchaseOrder = {
        id: newId("po"),
        customerId: customer.id,
        poNumber: draft.poNumber.trim(),
        dateReceived: draft.dateReceived,
        status: "active",
        notes: draft.notes,
        document: draft.document ?? null,
      };

      const lines: POLine[] = draft.lines.map((l) => ({
        id: newId("line"),
        poId: po.id,
        materialName: l.materialName.trim(),
        unit: l.unit ?? "cu.m",
        totalOrderedVolume: l.totalOrderedVolume,
        unitPrice: l.unitPrice,
        consumptionThresholdPercent: l.consumptionThresholdPercent,
      }));

      setState((s) => ({
        ...s,
        customers:
          draft.customer.kind === "new"
            ? [...s.customers, customer]
            : s.customers,
        pos: [...s.pos, po],
        lines: [...s.lines, ...lines],
      }));

      return { customer, po, lines };
    },
    [state.customers, state.pos]
  );

  const setPODocument = useCallback(
    (poId: string, document: PODocument | null) => {
      setState((s) => ({
        ...s,
        pos: s.pos.map((p) => (p.id === poId ? { ...p, document } : p)),
      }));
    },
    []
  );

  const markInvoicePaid = useCallback((invoiceId: string) => {
    setState((s) => ({
      ...s,
      invoices: s.invoices.map((i) =>
        i.id === invoiceId
          ? {
              ...i,
              status: "paid" as const,
              paidDate: new Date().toISOString().slice(0, 10),
            }
          : i
      ),
    }));
  }, []);

  const unlinkDRsFromInvoice = useCallback((invoiceId: string) => {
    setState((s) => ({
      ...s,
      drs: s.drs.map((d) =>
        d.invoiceId === invoiceId
          ? { ...d, invoiceId: null, status: "delivered" as const }
          : d
      ),
      invoices: s.invoices.filter((i) => i.id !== invoiceId),
    }));
  }, []);

  const acknowledgeAlert = useCallback((lineId: string) => {
    setState((s) => ({
      ...s,
      lines: s.lines.map((l) =>
        l.id === lineId ? { ...l, alertedAt: new Date().toISOString() } : l
      ),
    }));
  }, []);

  const value: Ctx = useMemo(
    () => ({
      ...state,
      role,
      setRole,
      reset,
      addDR,
      createInvoice,
      createPORequest,
      setPODocument,
      markInvoicePaid,
      unlinkDRsFromInvoice,
      acknowledgeAlert,
      drValue,
      invoiceTotal,
      consumptionForLine,
      customerById,
      poById,
      lineById,
      invoiceById,
      linesForPO,
      drsForLine,
      drsForInvoice,
      uninvoicedDRsForCustomer,
      customerOfLine,
    }),
    [
      state,
      role,
      setRole,
      reset,
      addDR,
      createInvoice,
      createPORequest,
      setPODocument,
      markInvoicePaid,
      unlinkDRsFromInvoice,
      acknowledgeAlert,
      drValue,
      invoiceTotal,
      consumptionForLine,
      customerById,
      poById,
      lineById,
      invoiceById,
      linesForPO,
      drsForLine,
      drsForInvoice,
      uninvoicedDRsForCustomer,
      customerOfLine,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}

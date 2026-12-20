export interface PackInformation {
  id: number;
  inn: string;
  packageLevel: number | string;
  status: number | string;
  productionStatus: number | string;
  reservedForJobId: number | null;
  createdAt: string;
  packageId: number;
  parentId: number | null;
  childrenCount: number;
  code: {
    ic: string;
    gtin: string | null;
    sn: string | null;
    netto: number | null;
    lotNumber: string | null;
    productionTime: string | null;
    expirationTime: string | null;
    codeExpiryDate: string | null;
  } | null;
}

export interface PackChange {
  field: string;
  title: string;
  oldValue: string | null;
  newValue: string | null;
  group: string | null;
}

export interface PackHistoryItem {
  historyId: number;
  operationDate: string;
  action: string;
  operationType: string;
  source: string;
  sourceType: string;
  documentId: string | null;
  documentType: string | null;
  documentNumber: string | null;
  jobId: number | null;
  comment: string | null;
  changesCount: number;
  highlights: PackChange[];
}

export interface PackHistoryEntry extends Omit<
  PackHistoryItem,
  "changesCount" | "highlights"
> {
  changes: PackChange[];
}

export interface PackDocumentItem {
  historyId: number;
  operationType: string;
  operationDate: string;
  documentId: string | null;
  documentNumber: string | null;
  documentType: string | null;
  senderName: string | null;
  senderInn: string | null;
  receiverName: string | null;
  receiverInn: string | null;
  hasChanges: boolean;
}

export interface PackContext {
  packId: string;
  inn: string;
}

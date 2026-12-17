export type CatalogTrustLevel = 'spec_verified' | 'doc_referenced' | 'needs_review';

export interface DeviceAuditSummary {
  deviceId: string;
  deviceName: string;
  trustLevel: CatalogTrustLevel;
  totalFields: number;
  verifiedLinksCount: number;
  brokenLinksCount: number;
  duplicateColumnsCount: number;
  genericFallbackCount: number;
  sqlMathLeakCount: number;
  specMatchedEndpoints: number;
  totalRestEndpoints: number;
  hasOfficialDocs: boolean;
  issues: string[];
}

export interface CatalogAuditTotals {
  totalDevices: number;
  totalFields: number;
  specVerifiedDevices: number;
  docReferencedDevices: number;
  needsReviewDevices: number;
  totalBrokenLinks: number;
  totalDuplicateColumns: number;
  totalGenericFallbacks: number;
  totalSqlMathLeaks: number;
}

export interface CatalogAuditReport {
  schemaVersion: '1.0.0';
  generatedAt: string;
  openApiSpecsUsed: string[];
  totals: CatalogAuditTotals;
  devices: Record<string, DeviceAuditSummary>;
}

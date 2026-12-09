export type ManifestItemStatus =
  | 'ok'            // HTTP 200 / exit 0 with populated payload
  | 'empty_ok'      // HTTP 200 / exit 0 with valid empty array or count: 0
  | 'access_denied' // HTTP 401/403 or CLI permission denied (Type B RBAC blocker)
  | 'unsupported'   // HTTP 404/405 or command not supported on this version/edition
  | 'error'         // Timeout, 5xx, TLS failure, or truncated output
  | 'skipped';      // Intentionally excluded by active API & Scope selection

export interface ManifestItemRecord {
  id: string;
  outputFile: string;
  endpointOrCommand: string;
  category: string;
  permissionTier: 'least_readonly' | 'multi_readonly' | 'elevated_optional';
  status: ManifestItemStatus;
  httpStatusOrExitCode: number;
  bytes: number;
  sha256?: string;
  allowEmpty?: boolean;
  error?: string; // Redacted 1-line error summary ONLY — never tokens/passwords
}

export interface CollectionManifest {
  schemaVersion: '1.0.0';
  generatedBy: 'InfraBlueprint';
  collectedAtUtc: string; // Strict UTC ISO 8601 (e.g. 2026-12-09T00:00:00Z)
  deviceId: string;
  deviceName: string;
  modelTier: string;
  osVersion: string;
  collectionMethod: string;
  activePurpose: string;
  activePermissionTier: 'least_readonly' | 'multi_readonly' | 'elevated_optional';
  requiredPermissions: string[];
  totals: {
    expected: number;
    ok: number;
    emptyOk: number;
    accessDenied: number;
    unsupported: number;
    error: number;
    skipped: number;
  };
  files: ManifestItemRecord[];
  errorLogFile: 'errors.log';
}

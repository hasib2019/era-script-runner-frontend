// Types mirroring the ERA Script Runner backend DTOs (enums serialize as strings).

export type DatabaseDialect =
  | "Oracle"
  | "SqlServer"
  | "PostgreSql"
  | "MySql"
  | "Sqlite";

export type RequestStatus =
  | "Submitted"
  | "Approved"
  | "Rejected"
  | "Executing"
  | "ExecutedSuccess"
  | "ExecutedFailed";

export type ExecutionStatus = "Success" | "Failed" | "RolledBack";
export type RowOperation = "Insert" | "Update" | "Delete";
export type ExecutionMode = "Workflow" | "Manual";

export interface Tenant {
  id: string;
  code: string;
  name: string;
  executionMode: ExecutionMode;
  isActive: boolean;
  createdUtc: string;
}

export type TargetEnvironment =
  | "Development"
  | "Test"
  | "Uat"
  | "Staging"
  | "Production";

export type FlashbackMode = "None" | "Undo" | "FlashbackDataArchive";

export type UserStatus = "Pending" | "Active" | "Disabled";

export type RiskTier = "None" | "Low" | "Medium" | "High" | "Critical";

export type RiskSeverity = "Info" | "Low" | "Medium" | "High" | "Critical";

export type SqlStatementKind =
  | "Unknown"
  | "Query"
  | "Dml"
  | "Ddl"
  | "Dcl"
  | "Tcl"
  | "PlSqlBlock";

export interface DialectCapabilities {
  serverVersion: string;
  supportsTransactionalDdl: boolean;
  supportsSavepoints: boolean;
  flashbackMode: FlashbackMode;
  storageEngine: string | null;
  statementTerminator: string;
  maxIdentifierLength: number;
  notes: string[];
}

export interface ConnectionResponse {
  id: string;
  tenantId: string;
  name: string;
  dialect: DatabaseDialect;
  environment: TargetEnvironment;
  host: string | null;
  port: number | null;
  serviceName: string | null;
  username: string | null;
  defaultSchema: string | null;
  secretRef: string | null;
  isProduction: boolean;
  isActive: boolean;
  probedCapabilities: DialectCapabilities | null;
  lastProbedUtc: string | null;
  createdUtc: string;
}

export interface RegisterConnectionRequest {
  tenantId: string;
  name: string;
  dialect: DatabaseDialect;
  environment: TargetEnvironment;
  host?: string | null;
  port?: number | null;
  serviceName?: string | null;
  username?: string | null;
  defaultSchema?: string | null;
  password?: string | null;
  secretRef?: string | null;
  rawConnectionString?: string | null;
}

export interface ConnectionTestResult {
  succeeded: boolean;
  latencyMs: number;
  serverVersion: string | null;
  errorCode: string | null;
  errorMessage: string | null;
}

export interface CapabilityProbeResult {
  succeeded: boolean;
  capabilities: DialectCapabilities | null;
  latencyMs: number;
  errorCode: string | null;
  errorMessage: string | null;
}

// --- Auth / users ---

export interface AuthenticatedUser {
  id: string;
  username: string;
  displayName: string;
  email: string;
  isBootstrap: boolean;
  roles: string[];
  permissions: string[];
}

export interface LoginResponse {
  accessToken: string;
  expiresAtUtc: string;
  isBreakGlass: boolean;
  user: AuthenticatedUser;
}

export interface SystemStatus {
  bootstrapLatched: boolean;
  activatedRealUsers: number;
  realUsersRemainingUntilLatch: number;
  totalUsers: number;
}

export interface RoleAssignmentView {
  roleCode: string;
  targetConnectionId: string | null;
}

export interface UserResponse {
  id: string;
  username: string;
  email: string;
  displayName: string;
  department: string | null;
  jobTitle: string | null;
  status: UserStatus;
  isBootstrap: boolean;
  activatedUtc: string | null;
  createdUtc: string;
  lastLoginUtc: string | null;
  roles: RoleAssignmentView[];
}

export interface CreateUserRequest {
  username: string;
  email: string;
  displayName: string;
  externalId?: string | null;
  roles: string[];
  activate: boolean;
}

// --- Validation ---

export interface RiskFlag {
  code: string;
  severity: RiskSeverity;
  message: string;
  statementIndex: number | null;
}

export interface StatementAnalysis {
  index: number;
  kind: SqlStatementKind;
  preview: string;
  flags: RiskFlag[];
}

export interface ScriptAnalysis {
  dialect: DatabaseDialect;
  statementCount: number;
  statements: StatementAnalysis[];
  flags: RiskFlag[];
  overallRisk: RiskTier;
  contentHash: string;
  advisory: boolean;
}

export const DIALECTS: DatabaseDialect[] = [
  "Oracle",
  "SqlServer",
  "PostgreSql",
  "MySql",
  "Sqlite",
];

export const ENVIRONMENTS: TargetEnvironment[] = [
  "Development",
  "Test",
  "Uat",
  "Staging",
  "Production",
];

export const ASSIGNABLE_ROLES = [
  "Admin",
  "Author",
  "Approver",
  "Executor",
  "Auditor",
];

// Permission constants (mirror backend Permissions).
export const Perm = {
  ConnectionsRead: "connections.read",
  ConnectionsManage: "connections.manage",
  ScriptsAuthor: "scripts.author",
  ScriptsSubmit: "scripts.submit",
  ScriptsApprove: "scripts.approve",
  ScriptsExecute: "scripts.execute",
  AuditRead: "audit.read",
  UsersManage: "users.manage",
  SystemAdmin: "system.admin",
} as const;

// --- Phase 2: requests, approvals, audit ---

export interface RequestResponse {
  id: string;
  code: string;
  tenantId: string;
  executionMode: ExecutionMode;
  assignedRunnerRole: string | null;
  assignedRunnerUserId: string | null;
  title: string;
  submitterUsername: string;
  submitterId: string;
  targetConnectionId: string;
  dialect: DatabaseDialect;
  status: RequestStatus;
  riskTier: RiskTier;
  statementCount: number;
  requiredApprovals: number;
  receivedApprovals: number;
  version: number;
  contentHash: string;
  approverUsername: string | null;
  approvedUtc: string | null;
  executionId: string | null;
  script: string;
  createdUtc: string;
  updatedUtc: string;
}

export interface SubmitRequestInput {
  tenantId: string;
  title: string;
  targetConnectionId: string;
  script: string;
  assignedRunnerUserId?: string | null;
  assignedRunnerRole?: string | null;
}

export interface ApprovalAction {
  id: string;
  requestId: string;
  actorId: string;
  actorUsername: string;
  decision: "Approved" | "Rejected";
  comment: string | null;
  hashSeen: string;
  actedUtc: string;
}

export interface AudExecution {
  id: string;
  requestId: string;
  scriptId: string;
  connectionId: string;
  connectionName: string;
  dialect: DatabaseDialect;
  executedByUsername: string;
  status: ExecutionStatus;
  statementsExecuted: number;
  rowsAffected: number;
  rowChangesCaptured: number;
  fidelityTier: string;
  contentHash: string | null;
  error: string | null;
  durationMs: number;
  startedUtc: string;
  finishedUtc: string;
}

export interface AudRowChange {
  id: string;
  executionId: string;
  sequence: number;
  tableName: string;
  operation: RowOperation;
  rowKey: string;
  oldValues: Record<string, unknown> | null;
  newValues: Record<string, unknown> | null;
  changedColumns: string[];
}

export interface AudScript {
  id: string;
  requestId: string;
  scriptText: string;
  contentHash: string;
  dialect: DatabaseDialect;
  createdUtc: string;
}

export interface ExecutionDetail {
  execution: AudExecution;
  rowChanges: AudRowChange[];
  script: AudScript | null;
}

export interface DialectDescriptor {
  dialect: DatabaseDialect;
  supportsExecution: boolean;
  supportsTransactionalDdl: boolean;
  supportsRowKeyCapture: boolean;
  rowKeyMechanism: string;
  captureFidelity: string;
  notes: string;
}

export interface CapturedRowChange {
  tableName: string;
  operation: RowOperation;
  rowKey: string;
  oldValues: Record<string, unknown> | null;
  newValues: Record<string, unknown> | null;
  changedColumns: string[];
}

export interface DryRunOutcome {
  succeeded: boolean;
  statementsExecuted: number;
  rowsAffected: number;
  error: string | null;
  fidelityTier: string;
  rowChanges: CapturedRowChange[];
}

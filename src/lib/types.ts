// Types mirroring the ERA Script Runner backend DTOs (enums serialize as strings).

export type DatabaseDialect = "Oracle" | "SqlServer" | "PostgreSql" | "MySql";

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
  name: string;
  dialect: DatabaseDialect;
  environment: TargetEnvironment;
  host?: string | null;
  port?: number | null;
  serviceName?: string | null;
  username?: string | null;
  defaultSchema?: string | null;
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
  UsersManage: "users.manage",
  SystemAdmin: "system.admin",
} as const;

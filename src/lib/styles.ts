import type { RequestStatus, RiskTier } from "./types";

export const STATUS_STYLE: Record<RequestStatus, string> = {
  Submitted: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200",
  Approved: "bg-sky-100 text-sky-800 dark:bg-sky-900 dark:text-sky-200",
  Rejected: "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200",
  Executing: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200",
  ExecutedSuccess: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200",
  ExecutedFailed: "bg-rose-100 text-rose-800 dark:bg-rose-900 dark:text-rose-200",
};

export const RISK_STYLE: Record<RiskTier, string> = {
  None: "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200",
  Low: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200",
  Medium: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200",
  High: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
  Critical: "bg-rose-100 text-rose-800 dark:bg-rose-900 dark:text-rose-200",
};

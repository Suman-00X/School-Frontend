import { useMemo } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api, fetchAll, type Query, segment } from "@/common/api";
import { useApiGet, useApiList, useApiMutation } from "@/common/hooks";
import type { Option } from "@/common/ui";
import type { ApiBody, ApiQuery, Schemas } from "@/common/api/contract";

export const LEDGER_PATH = "/finance/ledger";

export const ACCOUNT_TYPES = ["ASSET", "LIABILITY", "EQUITY", "INCOME", "EXPENSE"] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  ASSET: "Assets",
  LIABILITY: "Liabilities",
  EQUITY: "Equity",
  INCOME: "Income",
  EXPENSE: "Expenses"
};

export const ACCOUNT_TYPE_HINTS: Record<AccountType, string> = {
  ASSET: "What the school has or is owed (cash, bank)",
  LIABILITY: "What the school owes (advances, payables)",
  EQUITY: "The school's own funds",
  INCOME: "Money earned (fees, grants, donations)",
  EXPENSE: "Money spent (salaries, bills, repairs)"
};

/* Kept by their sub-ledgers (invoices, student credit): no manual journal lines */
export const CONTROL_KEYS = ["RECEIVABLES", "STUDENT_CREDIT"];

/* Types generated from the API's OpenAPI document (npm run api:types). inUse: it has journal
   lines, so it can't be removed (name and description stay editable) */
export type LedgerAccount = Schemas["LedgerAccount"];

export const accountLabel = (a: Pick<LedgerAccount, "code" | "name">) => `${a.code} ${a.name}`;

/* The whole chart of accounts (a school has tens of accounts, not thousands) */
export function useAllAccounts(enabled = true) {
  const q = useQuery({
    queryKey: [`${LEDGER_PATH}/accounts`, { all: true }],
    enabled,
    staleTime: 60_000,
    queryFn: async () =>
      (await fetchAll<LedgerAccount>(`${LEDGER_PATH}/accounts`, {}, { maxPages: 10 })).sort((a, b) =>
        a.code.localeCompare(b.code)
      )
  });
  return { ...q, accounts: q.data ?? [] };
}

export function useAccountOptions({ manualOnly = false }: { manualOnly?: boolean } = {}) {
  const { accounts, isLoading } = useAllAccounts();
  const options = useMemo<Option[]>(
    () =>
      accounts
        .filter(a => !manualOnly || !CONTROL_KEYS.includes(a.systemKey ?? ""))
        .map(a => ({ value: a.id, label: accountLabel(a), description: ACCOUNT_TYPE_LABELS[a.accountType] })),
    [accounts, manualOnly]
  );
  const byId = useMemo(() => new Map(accounts.map(a => [a.id, a])), [accounts]);
  return { options, byId, isLoading };
}

export const useAccount = (accountId: string | null) =>
  useApiGet<LedgerAccount>(accountId ? `${LEDGER_PATH}/accounts/${segment(accountId)}` : null);

export type AccountInput = ApiBody<"/finance/ledger/accounts", "post">;
/* Only the name and description change */
export type AccountChanges = ApiBody<"/finance/ledger/accounts/{accountId}", "patch">;

export const createAccount = (body: AccountInput) => api.post<LedgerAccount>(`${LEDGER_PATH}/accounts`, body);
export const updateAccount = ({ id, ...body }: AccountChanges & { id: string }) =>
  api.patch<LedgerAccount>(`${LEDGER_PATH}/accounts/${segment(id)}`, body);
export const removeAccount = (id: string) => api.delete<null>(`${LEDGER_PATH}/accounts/${segment(id)}`);

export const useLedgerMutation = <V, D>(fn: (v: V) => Promise<{ data: D; message: string }>) =>
  useApiMutation(fn, { invalidate: [LEDGER_PATH] });

/* ---- account ledger ---- */

/* balance: the running balance, in the account's normal direction */
export type LedgerLine = Schemas["AccountLedgerLine"];

export type LedgerMeta = Schemas["AccountLedgerMeta"];

export type AccountLedgerFilters = ApiQuery<"/finance/ledger/accounts/{accountId}/ledger">;

export function useAccountLedger(accountId: string, query: AccountLedgerFilters) {
  const path = `${LEDGER_PATH}/accounts/${segment(accountId)}/ledger`;
  return useQuery({
    queryKey: [path, query],
    placeholderData: keepPreviousData,
    queryFn: async ({ signal }) => {
      const res = await api.get<LedgerLine[]>(path, query as Query, { signal });
      return { rows: res.data, meta: res.meta as LedgerMeta, message: res.message };
    }
  });
}

/* ---- journal ---- */

export const SOURCE_TYPES = ["INVOICE", "PAYMENT", "REFUND", "STUDENT_CREDIT", "SETTLEMENT", "MANUAL"] as const;

export const SOURCE_LABELS: Record<string, string> = {
  INVOICE: "Invoice",
  PAYMENT: "Payment",
  REFUND: "Refund",
  STUDENT_CREDIT: "Student credit",
  SETTLEMENT: "Gateway settlement",
  MANUAL: "Manual entry"
};

export const sourceLabel = (t: string) => SOURCE_LABELS[t] ?? t.charAt(0) + t.slice(1).toLowerCase().replace(/_/g, " ");

/* reversedBy: the entry that reversed this one */
export type JournalEntry = Schemas["JournalEntry"];
export type JournalLine = JournalEntry["lines"][number];

export type JournalFilters = ApiQuery<"/finance/ledger/journal-entries">;

export const useJournal = (filters: JournalFilters, opts: { enabled?: boolean } = {}) =>
  useApiList<JournalEntry>(`${LEDGER_PATH}/journal-entries`, filters as Query, opts);

export const useJournalEntry = (entryId: string | null) =>
  useApiGet<JournalEntry>(entryId ? `${LEDGER_PATH}/journal-entries/${segment(entryId)}` : null);

export type ManualEntryInput = ApiBody<"/finance/ledger/journal-entries", "post">;
type ReversalInput = ApiBody<"/finance/ledger/journal-entries/{entryId}/reversal", "post">;

export const postEntry = (body: ManualEntryInput) => api.post<JournalEntry>(`${LEDGER_PATH}/journal-entries`, body);

export const reverseEntry = ({ entryId, reason, date }: ReversalInput & { entryId: string }) =>
  api.post<JournalEntry>(`${LEDGER_PATH}/journal-entries/${segment(entryId)}/reversal`, { reason, date });

/* ---- reports ---- */

export type TrialBalance = Schemas["TrialBalance"];

export const useTrialBalance = (asOf: string) =>
  useQuery({
    queryKey: [`${LEDGER_PATH}/trial-balance`, { asOf }],
    placeholderData: keepPreviousData,
    queryFn: async ({ signal }) =>
      (await api.get<TrialBalance>(`${LEDGER_PATH}/trial-balance`, { asOf: asOf || undefined }, { signal })).data
  });

/* concessions: negative, contra-income */
export type IncomeSummary = Schemas["IncomeSummary"];

export const useIncomeSummary = (from: string, to: string) =>
  useQuery({
    queryKey: [`${LEDGER_PATH}/income-summary`, { from, to }],
    enabled: !!from && !!to && from <= to,
    placeholderData: keepPreviousData,
    queryFn: async ({ signal }) =>
      (await api.get<IncomeSummary>(`${LEDGER_PATH}/income-summary`, { from, to }, { signal })).data
  });

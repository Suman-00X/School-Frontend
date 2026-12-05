import { Wallet } from "lucide-react";
import type { NavModule } from "./types";

export const FINANCE_MODULE: NavModule = {
  id: "finance",
  label: "Finance",
  icon: Wallet,
  /* Order: Collect, Invoices, Payments, Ledger, Setup, Activity */
  tabs: [
    { label: "Collect", to: "/finance/counter", permissions: ["finance.payments.collect"] },
    {
      label: "Invoices",
      to: "/finance/invoices",
      permissions: ["finance.invoices.read"],
      match: ["/finance/students"]
    },
    {
      label: "Payments",
      to: "/finance/payments",
      permissions: ["finance.payments.read", "finance.settlements.read"],
      match: ["/finance/refunds", "/finance/settlements"],
      opens: [
        { to: "/finance/payments", permission: "finance.payments.read" },
        { to: "/finance/settlements", permission: "finance.settlements.read" }
      ]
    },
    { label: "Ledger", to: "/finance/ledger", permissions: ["finance.ledger.read"] },
    {
      label: "Setup",
      to: "/finance/fee-heads",
      permissions: [
        "finance.feeHeads.read",
        "finance.feeStructures.read",
        "finance.installmentPlans.read",
        "finance.lateFeeRules.read",
        "finance.concessions.read",
        "finance.settings.read",
        "finance.paymentSettings.read"
      ],
      match: [
        "/finance/fee-structures",
        "/finance/installment-plans",
        "/finance/plan-assignments",
        "/finance/late-fee-rules",
        "/finance/concessions",
        "/finance/concession-grants",
        "/finance/settings"
      ],
      opens: [
        { to: "/finance/fee-heads", permission: "finance.feeHeads.read" },
        { to: "/finance/fee-structures", permission: "finance.feeStructures.read" },
        { to: "/finance/installment-plans", permission: "finance.installmentPlans.read" },
        { to: "/finance/late-fee-rules", permission: "finance.lateFeeRules.read" },
        { to: "/finance/concessions", permission: "finance.concessions.read" },
        { to: "/finance/settings", permission: "finance.settings.read" },
        { to: "/finance/settings", permission: "finance.paymentSettings.read" }
      ]
    },
    { label: "Activity", to: "/finance/activity", permissions: ["finance.activity.read"] }
  ]
};

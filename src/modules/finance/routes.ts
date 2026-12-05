import { createElement } from "react";
import type { RouteObject } from "react-router-dom";
import { SetupLayout } from "./shared";
import { routes as feeHeadRoutes } from "./fee-heads/routes";
import { routes as installmentPlanRoutes } from "./installment-plans/routes";
import { routes as lateFeeRuleRoutes } from "./late-fee-rules/routes";
import { routes as concessionRoutes } from "./concessions/routes";
import { routes as financeSettingsRoutes } from "./settings/routes";
import { recordRoutes as feeStructureRecordRoutes, routes as feeStructureRoutes } from "./fee-structures/routes";
import { routes as invoiceRoutes } from "./invoices/routes";
import { routes as paymentRoutes } from "./payments/routes";
import { routes as creditRoutes } from "./credits/routes";
import { routes as ledgerRoutes } from "./ledger/routes";
import { routes as activityRoutes } from "./activity/routes";

/* Finance › Setup (FI-01 to FI-06): the setup pages share one side list */
const setupRoutes: RouteObject[] = [
  ...feeHeadRoutes,
  ...feeStructureRoutes,
  ...installmentPlanRoutes,
  ...lateFeeRuleRoutes,
  ...concessionRoutes,
  ...financeSettingsRoutes
];

/* Finance operations (FI-07 to FI-14): collect, invoices, payments area, ledger area, student accounts, activity */
const operationsRoutes: RouteObject[] = [
  ...invoiceRoutes,
  ...paymentRoutes,
  ...creditRoutes,
  ...ledgerRoutes,
  ...activityRoutes
];

/* Routes of the finance module (its submodules add theirs here) */
export const routes: RouteObject[] = [
  { element: createElement(SetupLayout), children: setupRoutes },
  ...feeStructureRecordRoutes,
  ...operationsRoutes
];

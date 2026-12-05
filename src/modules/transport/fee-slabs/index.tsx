import type { RouteObject } from "react-router-dom";
import { RequirePermission } from "@/common/auth";
import { FeeSlabsPage } from "./pages/lazy";

export { useAllFeeSlabs, type FeeSlab } from "./api/feeSlabs";

export const routes: RouteObject[] = [
  { path: "/transport/fee-slabs", element: <RequirePermission permission="transport.feeSlabs.read"><FeeSlabsPage /></RequirePermission> }
];

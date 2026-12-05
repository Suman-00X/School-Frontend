import type { RouteObject } from "react-router-dom";
import { RequirePermission } from "@/common/auth";
import { CertificatesPage } from "./pages/lazy";

/* Routes inside the signed-in app shell */
export const routes: RouteObject[] = [
  {
    path: "/academics/certificates",
    element: (
      <RequirePermission permission={["academics.certificates.read", "academics.certificateFormats.read"]}>
        <CertificatesPage />
      </RequirePermission>
    )
  }
];

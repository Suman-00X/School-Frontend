import type { RouteObject } from "react-router-dom";
import { RequirePermission } from "@/common/auth";
import { DiaryPage } from "./pages/lazy";

/* Routes inside the signed-in app shell */
export const routes: RouteObject[] = [
  {
    path: "/academics/diary",
    element: (
      <RequirePermission permission="academics.diary.read">
        <DiaryPage />
      </RequirePermission>
    )
  }
];

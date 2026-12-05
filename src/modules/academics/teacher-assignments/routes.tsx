import type { RouteObject } from "react-router-dom";
import { ToCurriculum } from "./components/ToCurriculum";

export const routes: RouteObject[] = [{ path: "/academics/teacher-assignments", element: <ToCurriculum /> }];

import { createElement } from "react";
import type { RouteObject } from "react-router-dom";
import { SetupLayout } from "../components/SetupLayout";

/* Puts setup pages inside the Setup side list (for the module's routes, which are plain .ts) */
export const setupArea = (children: RouteObject[]): RouteObject => ({ element: createElement(SetupLayout), children });

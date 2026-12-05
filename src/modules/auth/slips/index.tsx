import type { RouteObject } from "react-router-dom";
import FirstSignInPage from "./pages/FirstSignInPage";

/* The slip's address: opens whether or not someone is signed in on this device */
export const linkRoutes: RouteObject[] = [{ path: "/first-sign-in", element: <FirstSignInPage /> }];


import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/components.css";
import "./styles/layout.css";
import { App } from "./app/App";
import { AppErrorBoundary, installChunkErrorRecovery, installGlobalErrorHandlers } from "./common/errors";
import { applyStoredPreferences } from "./common/theme/preferences";

applyStoredPreferences();
installGlobalErrorHandlers();
installChunkErrorRecovery();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </StrictMode>
);

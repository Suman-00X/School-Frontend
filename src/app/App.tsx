import { onlineManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "react-router-dom";
import { isApiError, isTimeoutError } from "@/common/api";
import { AuthProvider } from "@/common/auth";
import { AcademicYearProvider } from "@/common/academic-year/AcademicYearProvider";
import { ConfirmProvider, OfflineNotice, ToastProvider } from "@/common/ui";
import { router } from "./router";

/* Reads wait ("paused") while the browser is offline and resume by themselves on reconnect;
   the query layer only listens for the online/offline events, so start from the real state */
if (typeof navigator !== "undefined") onlineManager.setOnline(navigator.onLine !== false);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      /* 4xx never retries (403, 404, 409, 422 are answers, not glitches); a timeout has already
         waited long enough, so it shows its error with a Try again button at once */
      retry: (count, error) => !(isApiError(error) && error.status < 500) && !isTimeoutError(error) && count < 2
    },
    /* Writes are never retried, and fail at once when offline (networkMode "always") instead of
       waiting, spinner on, to be sent whenever the connection comes back */
    mutations: { retry: false, networkMode: "always" }
  }
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AcademicYearProvider>
          <ToastProvider>
            <ConfirmProvider>
              <RouterProvider router={router} />
              <OfflineNotice />
            </ConfirmProvider>
          </ToastProvider>
        </AcademicYearProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

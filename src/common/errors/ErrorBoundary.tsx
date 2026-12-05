import { Component, useEffect, useState, type ErrorInfo, type ReactNode } from "react";
import { isRouteErrorResponse, useLocation, useNavigate, useRouteError } from "react-router-dom";
import { RefreshCw, ServerCrash, WifiOff } from "lucide-react";
import { useOnline } from "@/common/hooks/useOnline";
import { Button, ButtonLink } from "@/common/ui/Button";
import { NotFound } from "@/common/ui/ErrorState";
import { EmptyState } from "@/common/ui/Feedback";
import { Page } from "@/common/ui/PageHeader";
import { isChunkLoadError, reloadForNewVersion } from "./chunks";
import { describeError, reportError } from "./report";

/* Errors thrown while a page renders. Three layers, so the least possible is lost:
   - <RouteError> is the errorElement of every page under the app shell: the rail, header and
     year switcher stay, only the content area shows the message.
   - <RootRouteError> is the errorElement of the router's root (sign-in pages, the shell itself).
   - <AppErrorBoundary> wraps the providers around the router.
   People see a plain message with "Try again" and "Go home"; the stack is shown in development only. */

const MESSAGE = "The rest of the app still works. Try again, or go back to the home page.";

/* A page's files could not be loaded: a new version is out, or the connection dropped. Offline,
   it says so and reloads by itself once the connection is back. */
function NewVersion() {
  const online = useOnline();
  const [offlineAtFirst] = useState(() => !online);
  useEffect(() => {
    if (online && offlineAtFirst) window.location.reload();
  }, [online, offlineAtFirst]);
  if (!online)
    return (
      <EmptyState
        icon={<WifiOff />}
        title="You're offline"
        message="This page hasn't been opened on this device yet, so it needs a connection. It will load as soon as you're back online."
      />
    );
  return (
    <EmptyState
      icon={<RefreshCw />}
      title="This page couldn't be loaded"
      message="A new version of the app may be available, or the connection dropped. Reload to continue."
      actions={
        <Button variant="primary" onClick={() => window.location.reload()}>
          Reload
        </Button>
      }
    />
  );
}

function DevDetails({ error }: { error: unknown }) {
  if (!import.meta.env.DEV) return null;
  return (
    <details className="error-details">
      <summary>Technical details (development only)</summary>
      <pre>{describeError(error)}</pre>
    </details>
  );
}

/* Inside the shell: the page area only */
export function RouteError() {
  const error = useRouteError();
  const location = useLocation();
  const navigate = useNavigate();
  const chunk = isChunkLoadError(error);
  useEffect(() => {
    /* Once by itself; if that already happened, the panel below offers it */
    if (chunk && reloadForNewVersion()) return;
    reportError(error, { source: chunk ? "chunk" : "route", path: location.pathname });
  }, [error, chunk, location.pathname]);
  if (chunk)
    return (
      <Page>
        <div role="alert">
          <NewVersion />
        </div>
      </Page>
    );
  if (isRouteErrorResponse(error) && error.status === 404)
    return (
      <Page>
        <NotFound message="This page does not exist." />
      </Page>
    );
  /* A navigation to the same address clears the router's error and renders the page again */
  const retry = () => navigate(location.pathname + location.search + location.hash, { replace: true });
  return (
    <Page>
      <div role="alert">
        <EmptyState
          icon={<ServerCrash />}
          title="Something went wrong on this page"
          message={MESSAGE}
          actions={
            <>
              <Button variant="primary" onClick={retry}>
                Try again
              </Button>
              <ButtonLink to="/">Go home</ButtonLink>
            </>
          }
        />
      </div>
      <DevDetails error={error} />
    </Page>
  );
}

/* Outside the shell: the whole window, with plain links (the router may be what failed) */
function FullPageError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <div className="page-loader full" role="alert">
      <EmptyState
        icon={<ServerCrash />}
        title="Something went wrong"
        message="Try again, or go back to the home page."
        actions={
          <>
            <Button variant="primary" onClick={onRetry}>
              Try again
            </Button>
            <a className="btn" href="/">
              Go home
            </a>
          </>
        }
      />
      <DevDetails error={error} />
    </div>
  );
}

export function RootRouteError() {
  const error = useRouteError();
  const chunk = isChunkLoadError(error);
  useEffect(() => {
    if (chunk && reloadForNewVersion()) return;
    reportError(error, { source: chunk ? "chunk" : "route" });
  }, [error, chunk]);
  if (chunk)
    return (
      <div className="page-loader full" role="alert">
        <NewVersion />
      </div>
    );
  return <FullPageError error={error} onRetry={() => window.location.reload()} />;
}

export class AppErrorBoundary extends Component<{ children: ReactNode }, { error: unknown }> {
  state: { error: unknown } = { error: null };

  static getDerivedStateFromError(error: unknown) {
    return { error };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    reportError(error, { source: "app", componentStack: info.componentStack ?? undefined });
  }

  render() {
    if (this.state.error)
      return <FullPageError error={this.state.error} onRetry={() => this.setState({ error: null })} />;
    return this.props.children;
  }
}

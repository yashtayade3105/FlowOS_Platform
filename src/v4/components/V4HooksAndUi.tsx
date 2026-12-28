/** Reusable hooks, ErrorBoundary, pagination & governance chrome matching FlowOS ATLAS design. */
import React, { useEffect, useState, type ReactNode } from "react";
import { AlertTriangle, LockKeyhole, RefreshCw, ShieldCheck } from "lucide-react";
import { V4ApiError, v4Get } from "../client";
import type { GovernanceContract, V4Operation } from "../contracts";

export type V4ResourceState<T> = {
  data: T | null;
  loading: boolean;
  error: string | null;
  errorCode: string | null;
};

export function useV4Resource<T>(
  op: V4Operation,
  params: Record<string, string | number | undefined>,
  enabled: boolean,
  operatorKey: string,
  refreshToken: number
): V4ResourceState<T> {
  const paramKey = JSON.stringify(params);
  const [state, setState] = useState<V4ResourceState<T> & { key: string }>({
    data: null,
    loading: false,
    error: null,
    errorCode: null,
    key: "",
  });

  useEffect(() => {
    if (!enabled) {
      setState({ data: null, loading: false, error: null, errorCode: null, key: "" });
      return;
    }
    const ctrl = new AbortController();
    const activeKey = `${op}|${paramKey}|${operatorKey}|${refreshToken}`;
    setState({ data: null, loading: true, error: null, errorCode: null, key: activeKey });
    v4Get<T>(op, JSON.parse(paramKey), {
      operatorKey,
      signal: ctrl.signal,
      bypassCache: refreshToken > 0,
    })
      .then((data) => {
        if (!ctrl.signal.aborted) {
          setState({ data, loading: false, error: null, errorCode: null, key: activeKey });
        }
      })
      .catch((err) => {
        if (ctrl.signal.aborted) return;
        const msg = err instanceof Error ? err.message : "Backend request failed";
        const code = err instanceof V4ApiError ? err.errorCode : "FETCH_ERROR";
        setState({ data: null, loading: false, error: msg, errorCode: code, key: activeKey });
      });
    return () => ctrl.abort();
  }, [op, paramKey, enabled, operatorKey, refreshToken]);

  const expectedKey = `${op}|${paramKey}|${operatorKey}|${refreshToken}`;
  if (!enabled) return { data: null, loading: false, error: null, errorCode: null };
  if (state.key !== expectedKey) return { data: null, loading: true, error: null, errorCode: null };
  return state;
}

export class V4ErrorBoundary extends React.Component<
  { children: ReactNode; fallbackTitle?: string },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: ReactNode; fallbackTitle?: string }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }
  static getDerivedStateFromError(err: Error) {
    return { hasError: true, message: err.message };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="notice warning" role="alert">
          <AlertTriangle size={20} />
          <div>
            <strong>{this.props.fallbackTitle || "Workspace rendering error"}</strong>
            <p>{this.state.message}</p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function V4LoadingBlock({ label = "Loading verified V4 data…" }: { label?: string }) {
  return (
    <div className="empty" role="status" aria-live="polite">
      <RefreshCw className="spin" size={22} />
      <p>{label}</p>
    </div>
  );
}

export function V4ErrorNotice({
  title = "Backend request unavailable",
  error,
  errorCode,
}: {
  title?: string;
  error: string;
  errorCode?: string | null;
}) {
  return (
    <div className="notice warning" role="alert">
      <AlertTriangle size={19} />
      <div>
        <strong>
          {title} {errorCode ? `(${errorCode})` : ""}
        </strong>
        <p>{error}</p>
      </div>
    </div>
  );
}

export function V4GovernanceStrip({ governance }: { governance?: GovernanceContract | null }) {
  const g = governance;
  return (
    <div className="notice">
      <LockKeyhole size={18} />
      <div>
        <strong>
          Research Governance Locked · Policy: {g?.policy ?? "SHADOW_ONLY"} · Live Weight: {g?.live_weight ?? 0}% · PIT Certified:{" "}
          {g?.pit_certified ? "True" : "False"}
        </strong>
        <p>
          {g?.production_eligible === false
            ? "Production promotion disabled (`production_eligible=false`, `auto_promote=false`). Research scores are not buy/sell advice."
            : "Shadow-only research mode active."}
        </p>
      </div>
      <span className="badge neutral">
        <ShieldCheck size={12} /> No Order Execution
      </span>
    </div>
  );
}

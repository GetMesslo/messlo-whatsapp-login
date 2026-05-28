import { useCallback, useMemo, useRef, useState } from "react";
import { MessloWhatsAppLoginClient } from "../client";
import { MessloWhatsAppLoginError } from "../errors";
import type { MessloWhatsAppLoginClientOptions, StartSessionResponse } from "../types";

export interface UseMessloWhatsAppLoginOptions extends MessloWhatsAppLoginClientOptions {
  /**
   * Called after verification token is received.
   * Usually used to call your backend and finalize app auth.
   */
  onVerified: (verificationToken: string, session: StartSessionResponse) => Promise<void> | void;
  onError?: (error: MessloWhatsAppLoginError) => void;
}

export interface UseMessloWhatsAppLoginResult {
  session: StartSessionResponse | null;
  isStarting: boolean;
  isWaiting: boolean;
  error: string;
  start: () => Promise<void>;
  retry: () => Promise<void>;
  reset: () => void;
}

/**
 * React hook that encapsulates session creation + verification waiting.
 */
export function useMessloWhatsAppLogin(
  options: UseMessloWhatsAppLoginOptions
): UseMessloWhatsAppLoginResult {
  const client = useMemo(
    () =>
      new MessloWhatsAppLoginClient({
        basePath: options.basePath,
        fetcher: options.fetcher
      }),
    [options.basePath, options.fetcher]
  );

  const [session, setSession] = useState<StartSessionResponse | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [isWaiting, setIsWaiting] = useState(false);
  const [error, setError] = useState("");
  const abortRef = useRef<AbortController | null>(null);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setSession(null);
    setError("");
    setIsStarting(false);
    setIsWaiting(false);
  }, []);

  const emitError = useCallback(
    (err: unknown) => {
      const normalized =
        err instanceof MessloWhatsAppLoginError
          ? err
          : new MessloWhatsAppLoginError(
              err instanceof Error ? err.message : "Unexpected WhatsApp login error"
            );
      setError(normalized.message);
      options.onError?.(normalized);
    },
    [options]
  );

  const start = useCallback(async () => {
    abortRef.current?.abort();
    abortRef.current = new AbortController();
    setError("");
    setSession(null);
    setIsStarting(true);
    setIsWaiting(false);

    try {
      const started = await client.startSession();
      setSession(started);
      setIsStarting(false);
      setIsWaiting(true);

      const verificationToken = await client.waitForVerification(
        started.sessionId,
        started.subscribeToken,
        { signal: abortRef.current.signal }
      );
      setIsWaiting(false);
      await options.onVerified(verificationToken, started);
    } catch (err) {
      setIsStarting(false);
      setIsWaiting(false);
      setSession(null);
      emitError(err);
    }
  }, [client, emitError, options]);

  return {
    session,
    isStarting,
    isWaiting,
    error,
    start,
    retry: start,
    reset
  };
}

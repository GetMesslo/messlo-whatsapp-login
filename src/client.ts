import { MessloWhatsAppLoginError } from "./errors";
import type {
  MessloWhatsAppLoginClientOptions,
  StartSessionResponse,
  StatusResponse,
  WaitForVerificationOptions
} from "./types";

const DEFAULT_TIMEOUT_MS = 120000;

function joinUrl(basePath: string, suffix: string): string {
  return `${basePath.replace(/\/$/, "")}/${suffix.replace(/^\//, "")}`;
}

async function readJsonSafe(res: Response): Promise<unknown> {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

function getErrorMessage(payload: unknown, fallback: string): string {
  if (payload && typeof payload === "object") {
    const record = payload as Record<string, unknown>;
    const direct = typeof record.message === "string" ? record.message : null;
    if (direct) return direct;
    const nestedError = record.error;
    if (nestedError && typeof nestedError === "object") {
      const nestedMessage = (nestedError as Record<string, unknown>).message;
      if (typeof nestedMessage === "string") return nestedMessage;
    }
  }
  return fallback;
}

/**
 * Framework-agnostic client for Messlo Login with WhatsApp.
 * Use this in React, Next.js, or any browser app.
 */
export class MessloWhatsAppLoginClient {
  private readonly basePath: string;
  private readonly fetcher: typeof fetch;

  constructor(options: MessloWhatsAppLoginClientOptions) {
    if (!options.basePath || !String(options.basePath).trim()) {
      throw new MessloWhatsAppLoginError("basePath is required");
    }
    this.basePath = options.basePath;
    const fetchImpl = options.fetcher ?? globalThis.fetch;
    this.fetcher = (input: RequestInfo | URL, init?: RequestInit) =>
      fetchImpl.call(globalThis, input, init);
  }

  /**
   * Starts a new WhatsApp login session and returns a QR-ready wa.me link.
   */
  async startSession(): Promise<StartSessionResponse> {
    const res = await this.fetcher(joinUrl(this.basePath, "start"), {
      method: "POST"
    });
    const payload = await readJsonSafe(res);

    if (!res.ok) {
      throw new MessloWhatsAppLoginError(
        getErrorMessage(payload, "Could not start WhatsApp login"),
        { status: res.status }
      );
    }

    const data = payload as Partial<StartSessionResponse>;
    if (!data?.sessionId || !data?.waLink || !data?.subscribeToken) {
      throw new MessloWhatsAppLoginError("Invalid start-session response");
    }

    return {
      sessionId: data.sessionId,
      waLink: data.waLink,
      subscribeToken: data.subscribeToken,
      loginCode: data.loginCode,
      displayPhoneNumber: data.displayPhoneNumber
    };
  }

  /**
   * Reads current verification status for a specific session.
   */
  async getStatus(sessionId: string): Promise<StatusResponse> {
    const res = await this.fetcher(
      joinUrl(this.basePath, `status/${encodeURIComponent(sessionId)}`),
      { method: "GET" }
    );
    const payload = await readJsonSafe(res);

    if (!res.ok) {
      throw new MessloWhatsAppLoginError(
        getErrorMessage(payload, "Could not fetch WhatsApp login status"),
        { status: res.status }
      );
    }

    const data = payload as StatusResponse;
    if (typeof data?.success !== "boolean") {
      throw new MessloWhatsAppLoginError("Invalid status response");
    }
    return data;
  }

  /**
   * Waits for session verification using SSE, then resolves with verification token.
   */
  async waitForVerification(
    sessionId: string,
    subscribeToken: string,
    options: WaitForVerificationOptions = {}
  ): Promise<string> {
    const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

    return new Promise<string>((resolve, reject) => {
      const url = joinUrl(
        this.basePath,
        `events/${encodeURIComponent(sessionId)}?token=${encodeURIComponent(subscribeToken)}`
      );
      const es = new EventSource(url);
      let settled = false;

      const timeoutId = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        es.close();
        reject(new MessloWhatsAppLoginError("WhatsApp login timed out"));
      }, timeoutMs);

      const cleanup = (): void => {
        window.clearTimeout(timeoutId);
        es.close();
      };

      const finishWithError = (message: string): void => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new MessloWhatsAppLoginError(message));
      };

      const onAbort = (): void => finishWithError("WhatsApp login was aborted");
      options.signal?.addEventListener("abort", onAbort, { once: true });

      es.onmessage = async (event): Promise<void> => {
        if (settled) return;
        try {
          const data = JSON.parse(event.data) as { event?: string };
          if (data.event === "verified") {
            const status = await this.getStatus(sessionId);
            if (!status.success || !status.verificationToken) {
              finishWithError("Verification completed but token is missing");
              return;
            }
            settled = true;
            cleanup();
            resolve(status.verificationToken);
          } else if (data.event === "expired") {
            finishWithError("WhatsApp login session expired");
          } else if (data.event === "error") {
            finishWithError("WhatsApp login event stream failed");
          }
        } catch {
          finishWithError("Invalid WhatsApp login event payload");
        }
      };

      es.onerror = (): void => {
        if (settled) return;
        if (es.readyState === EventSource.CLOSED) {
          finishWithError("WhatsApp login event stream disconnected");
        }
      };
    });
  }
}

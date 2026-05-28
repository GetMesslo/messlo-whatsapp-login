export type MessloAuthMode = "login" | "register";

export interface StartSessionResponse {
  sessionId: string;
  loginCode?: string;
  waLink: string;
  displayPhoneNumber?: string;
  subscribeToken: string;
}

export interface StatusPendingResponse {
  success: false;
  status: string;
}

export interface StatusVerifiedResponse {
  success: true;
  verificationToken: string;
}

export type StatusResponse = StatusPendingResponse | StatusVerifiedResponse;

export interface MessloWhatsAppLoginClientOptions {
  /**
   * Base URL where your app proxies Messlo login endpoints.
   * Example: "/api/auth/whatsapp-login" (Next.js proxy route)
   */
  basePath: string;
  /**
   * Optional fetch implementation for testing/SSR customization.
   */
  fetcher?: typeof fetch;
}

export interface WaitForVerificationOptions {
  signal?: AbortSignal;
  /**
   * Optional timeout to auto-abort waiting.
   */
  timeoutMs?: number;
}

export type LoginEvent =
  | { type: "session_started"; session: StartSessionResponse }
  | { type: "verified"; sessionId: string; verificationToken: string }
  | { type: "expired"; sessionId: string }
  | { type: "error"; message: string };

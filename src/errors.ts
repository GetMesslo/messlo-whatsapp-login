export class MessloWhatsAppLoginError extends Error {
  public readonly status?: number;
  public readonly code?: string;

  constructor(message: string, details?: { status?: number; code?: string }) {
    super(message);
    this.name = "MessloWhatsAppLoginError";
    this.status = details?.status;
    this.code = details?.code;
  }
}

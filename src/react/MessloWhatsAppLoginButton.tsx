import React from "react";
import { useMessloWhatsAppLogin, type UseMessloWhatsAppLoginOptions } from "./useMessloWhatsAppLogin";
import { getWhatsAppQrCodeUrl } from "../utils";

export interface MessloWhatsAppLoginButtonProps extends UseMessloWhatsAppLoginOptions {
  className?: string;
  label?: string;
  waitingLabel?: string;
  startingLabel?: string;
  retryLabel?: string;
  /**
   * Controls how session action is presented.
   * - "link": show only open WhatsApp link
   * - "qr": show only QR code
   * - "both": show both QR code and open link
   */
  displayMode?: "link" | "qr" | "both";
  openLinkLabel?: string;
  qrImageAlt?: string;
  qrSize?: number;
}

/**
 * Small reference component for quick integration.
 * Most production teams should compose their own UI using `useMessloWhatsAppLogin`.
 */
export function MessloWhatsAppLoginButton(props: MessloWhatsAppLoginButtonProps): JSX.Element {
  const {
    className,
    label = "Login with WhatsApp",
    waitingLabel = "Waiting for WhatsApp verification...",
    startingLabel = "Preparing WhatsApp login...",
    retryLabel = "Generate new QR/message",
    displayMode = "link",
    openLinkLabel = "Open WhatsApp",
    qrImageAlt = "WhatsApp login QR code",
    qrSize = 256,
    ...hookOptions
  } = props;

  const { session, isStarting, isWaiting, error, start, retry } = useMessloWhatsAppLogin(hookOptions);
  const shouldShowQr = displayMode === "qr" || displayMode === "both";
  const shouldShowLink = displayMode === "link" || displayMode === "both";
  const qrCodeUrl = session?.waLink ? getWhatsAppQrCodeUrl(session.waLink, qrSize) : null;

  return (
    <div className={className}>
      <button type="button" onClick={() => void start()} disabled={isStarting || isWaiting}>
        {isStarting ? startingLabel : label}
      </button>

      {session?.waLink && shouldShowLink ? (
        <div style={{ marginTop: 12 }}>
          <a href={session.waLink} target="_blank" rel="noreferrer">
            {openLinkLabel}
          </a>
        </div>
      ) : null}
      {qrCodeUrl && shouldShowQr ? (
        <div style={{ marginTop: 12 }}>
          <img src={qrCodeUrl} alt={qrImageAlt} width={qrSize} height={qrSize} />
        </div>
      ) : null}

      {isWaiting ? <p style={{ marginTop: 8 }}>{waitingLabel}</p> : null}

      {error ? (
        <div style={{ marginTop: 8 }}>
          <p>{error}</p>
          <button type="button" onClick={() => void retry()}>
            {retryLabel}
          </button>
        </div>
      ) : null}
    </div>
  );
}

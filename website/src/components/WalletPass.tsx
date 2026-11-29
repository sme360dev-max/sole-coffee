"use client";

import { useMemo, useRef } from "react";
import qrcode from "qrcode-generator";
import { RoundMark } from "@/components/graphic/RoundMark";
import { Button } from "@/components/Button";

/** A QR code as one SVG path (one square per dark module), crisp at any size. */
function Qr({ value }: { value: string }) {
  const { size, d } = useMemo(() => {
    const qr = qrcode(0, "M");
    qr.addData(value);
    qr.make();
    const n = qr.getModuleCount();
    let path = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) path += `M${c + 2} ${r + 2}h1v1h-1z`;
    return { size: n + 4, d: path };
  }, [value]);
  return (
    <svg className="wpass-qr" viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Membership QR code" data-testid="pass-qr" shapeRendering="crispEdges">
      <rect width={size} height={size} fill="#fff" />
      <path d={d} fill="#1e1a18" />
    </svg>
  );
}

/**
 * Add to Apple Wallet / Add to Google Wallet, as a preview: each opens a modal with the pass as
 * it would look in the wallet, in the tier's colours (burgundy, gold or noir): the ŚOLE mark,
 * the member's name, stamps x/8 and a QR code for the counter. No real pass is made: a .pkpass needs an Apple Developer certificate and
 * a signing server, which this front-end demo does not have.
 *
 * The official badges, unaltered (public/wallet): "Add to Apple Wallet" (US, black; Apple's file,
 * via Wikimedia Commons) and "Add to Google Wallet" (Google Wallet brand guidelines), both 48px
 * tall with clear space round them.
 */
export function WalletPass({ name, number, stamps, of, tier = "member" }: { name: string; number: string; stamps: number; of: number; tier?: "member" | "gold" | "noir" }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const open = () => dialog.current?.showModal();
  return (
    <div className="wallet">
      <div className="wallet-buttons">
        {/* the official Add to Apple Wallet badge (US, black), unaltered */}
        <button type="button" className="wallet-badge wallet-badge--apple" onClick={open} data-testid="wallet-apple" aria-label="Add to Apple Wallet">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/wallet/add-to-apple-wallet.svg" width={155} height={48} alt="" />
        </button>
        {/* the official Google Wallet button, unaltered (Google Wallet brand guidelines) */}
        <button type="button" className="wallet-badge" onClick={open} data-testid="wallet-google" aria-label="Add to Google Wallet">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/wallet/add-to-google-wallet.svg" width={272} height={48} alt="" />
        </button>
      </div>
      <dialog ref={dialog} className="wpass-dialog" aria-labelledby="wpass-title" data-testid="pass-preview" onClick={(event) => event.target === dialog.current && dialog.current?.close()}>
        <div className="wpass-wrap">
          <div className="wpass" data-tier={tier} data-testid="pass">
            <div className="wpass-top">
              <RoundMark className="wpass-mark" size={40} compact />
              <span className="wpass-brand">ŚOLE</span>
              <span className="wpass-kind">{tier === "member" ? "Society" : tier === "gold" ? "Gold" : "Noir"}</span>
            </div>
            <div className="wpass-row">
              <div>
                <p className="wpass-label">Member</p>
                <p id="wpass-title" className="wpass-name" data-testid="pass-name">
                  {name || "Your name"}
                </p>
              </div>
              <div className="wpass-right">
                <p className="wpass-label">Stamps</p>
                <p className="wpass-stamps" data-testid="pass-stamps">
                  {stamps}/{of}
                </p>
              </div>
            </div>
            <div className="wpass-code">
              <Qr value={`SOLE-SOCIETY:${number}`} />
              <p className="wpass-number">{number}</p>
            </div>
          </div>
          <p className="wpass-note" data-testid="pass-note">
            Demo preview: a real pass needs an Apple Developer certificate and a signing server.
          </p>
          <form method="dialog">
            <Button variant="secondary" className="wpass-close" type="submit" data-testid="pass-close">
              Close
            </Button>
          </form>
        </div>
      </dialog>
    </div>
  );
}

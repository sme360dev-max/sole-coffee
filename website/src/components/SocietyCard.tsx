"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { STAMPS_FOR_REWARD, type Tier, alignStampLog, canRedeem, memberNumber, stampDate, stampTilt, stampsRemaining, tierFor, tierInfo, tierProgress } from "@/lib/society";
import { clipImages, site, societyRules } from "@/lib/content";
import { societyActions, stampFallback, useAccount, useSocietyCard, useStampLog } from "@/lib/store";
import { RoundMark } from "@/components/graphic/RoundMark";
import { WaxSeal } from "@/components/WaxSeal";
import { WalletPass } from "@/components/WalletPass";
import { Picture } from "@/components/Picture";
import { useTilt } from "@/lib/useTilt";
import { Button } from "@/components/Button";
import { live } from "@/lib/api";

const noSubscription = () => () => {};
/** the stamp tools are for the developer and the owner's walkthrough: only with ?demo=1 in the address */
const demoInUrl = () => new URLSearchParams(window.location.search).get("demo") === "1";
const reducedMotion = {
  subscribe: (listener: () => void) => {
    const list = window.matchMedia("(prefers-reduced-motion: reduce)");
    list.addEventListener("change", listener);
    return () => list.removeEventListener("change", listener);
  },
  get: () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
};
const RANK: Record<Tier, number> = { member: 0, gold: 1, noir: 2 };
const todayIso = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

/**
 * The ŚOLE Society card, lying on the marble counter under the spotlight. Its material follows
 * the tier (lifetime visits): Member burgundy, Gold brushed metal, Noir black with gold foil; moving
 * up plays the tier-up once (a full flip, the new material sweeping across, the light lifting,
 * then "Welcome to Gold."). As a Member card it is burgundy, the cup's
 * floral pattern debossed faintly into it, a gold double rule, the title in gold foil that
 * catches the light as the card tilts towards the pointer (6° at most), eight wax-seal places,
 * the member's name and number. Each visit presses a burgundy wax Ś seal: the card dips 3px and
 * the wax spreads. The eighth turns the card over to the reward; redeeming starts a fresh card.
 * Under it, the wallet passes (a preview). With ?demo=1 in the address, the demo controls show:
 * a row under the card and a small "Demo tools" toggle at the bottom right. The rules are lib/society's; everything is saved in this browser only.
 */
export function SocietyCard() {
  const card = useSocietyCard();
  const log = useStampLog();
  const account = useAccount();
  const hydrated = useSyncExternalStore(noSubscription, () => true, () => false);
  const asked = useSyncExternalStore(noSubscription, demoInUrl, () => false);
  const tooling = !live && asked;
  const reduced = useSyncExternalStore(reducedMotion.subscribe, reducedMotion.get, () => false);
  const [just, setJust] = useState(0);
  const [busy, setBusy] = useState(false);
  const [enjoy, setEnjoy] = useState(false);
  const [tools, setTools] = useState(false);
  const busyRef = useRef(false);
  const stageRef = useRef<HTMLDivElement>(null);
  useTilt(stageRef, 6);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), []);
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  const ready = canRedeem(card, STAMPS_FOR_REWARD);
  const remaining = stampsRemaining(card, STAMPS_FOR_REWARD);
  const entries = alignStampLog(log, card.stamps, stampFallback);
  // the eighth seal is seen landing before the card turns over
  const turned = ready && just === 0;
  const holder = account?.name ?? "";
  // live: the day the account was made; demo: today
  const joined = hydrated ? (account?.since ?? todayIso()) : "";
  const number = joined ? memberNumber(holder, joined) : "SO-0000-0000";

  // the tier, from lifetime visits; moving up plays the tier-up once (flip, the new material sweeps across, the light lifts)
  const tier = hydrated ? tierFor(card.visits) : "member";
  const progress = tierProgress(hydrated ? card.visits : 0);
  const [shownTier, setShownTier] = useState<Tier>(tier);
  const [upgrade, setUpgrade] = useState<Tier | null>(null);
  const [welcome, setWelcome] = useState<Tier | null>(null);
  if (tier !== shownTier && !upgrade) {
    if (RANK[tier] > RANK[shownTier] && hydrated && !reduced) {
      setUpgrade(tier);
    } else {
      setShownTier(tier);
      if (RANK[tier] > RANK[shownTier]) setWelcome(tier);
    }
  }
  useEffect(() => {
    if (!upgrade) return;
    const id = window.setTimeout(() => {
      setShownTier(upgrade);
      setWelcome(upgrade);
      setUpgrade(null);
    }, 1900);
    return () => window.clearTimeout(id);
  }, [upgrade]);

  /** One visit = one stamp. A second click while the seal is landing does nothing. */
  const addVisit = () => {
    if (busyRef.current || ready) return;
    busyRef.current = true;
    setBusy(true);
    setEnjoy(false);
    const n = card.stamps + 1;
    societyActions.stamp(stampFallback(n - 1).item);
    setJust(n);
    later(
      () => {
        busyRef.current = false;
        setBusy(false);
        setJust(0);
      },
      reduced ? 0 : 900,
    );
  };

  const [redeemError, setRedeemError] = useState("");
  const redeemTicket = async () => {
    if (!ready || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setRedeemError("");
    const result = await societyActions.redeem();
    busyRef.current = false;
    setBusy(false);
    if (!result.ok) {
      setRedeemError(result.error);
      return;
    }
    setEnjoy(true);
  };

  const demo = (action: () => void) => {
    if (busyRef.current) return;
    action();
    setEnjoy(false);
    setJust(0);
  };

  return (
    <div className="soc" data-testid="society-card">
      <p className="soc-status" aria-live="polite" data-testid="society-status">
        {ready ? "Your coffee is on us." : remaining === 1 ? "1 stamp to go." : `${remaining} stamps to go.`}
      </p>
      <p className="soc-welcome" role="status" data-testid="tier-welcome">
        {welcome && !upgrade ? `Welcome to ${tierInfo(welcome).name}.` : ""}
      </p>

      <div className="soc-scene" data-testid="society-scene" data-flash={upgrade || undefined}>
        <span className="soc-prop soc-prop--cup" aria-hidden="true">
          <Picture image={clipImages.cups.sand} sizes="(max-width: 767px) 22vw, 160px" alt="" />
        </span>
        <span className="soc-prop soc-prop--moka" aria-hidden="true">
          <Picture image={clipImages.stickers.moka} sizes="(max-width: 767px) 20vw, 130px" alt="" />
        </span>
        <span className="soc-counter" aria-hidden="true" />
        <span className="soc-pool" aria-hidden="true" />

        <div ref={stageRef} className="soc-stage" data-turned={turned || undefined}>
          <span className="soc-contact" aria-hidden="true" />
          <div className="soc-flip" data-press={just > 0 || undefined} data-upgrade={upgrade || undefined}>
            {/* the card: burgundy, the floral deboss, a gold double rule, eight wax-seal places */}
            <div className="soc-face soc-front" data-tier={shownTier} inert={turned} aria-label={`${card.stamps} of ${STAMPS_FOR_REWARD} stamps collected`} role="group" data-testid="stamps" data-stamps={card.stamps}>
              {upgrade && <span className="soc-sweep" data-tier={upgrade} aria-hidden="true" data-testid="tier-sweep" />}
              <div className="soc-head">
                <RoundMark className="soc-mark" size={46} />
                <div className="soc-titles">
                  <p className="soc-name cond soc-foil">The ŚOLE Society</p>
                  <p className="soc-kicker" data-testid="tier-name">
                    {`${tierInfo(shownTier).name} card`}
                  </p>
                </div>
              </div>
              <ol className="soc-spots">
                {Array.from({ length: STAMPS_FOR_REWARD }, (_, i) => {
                  const n = i + 1;
                  const entry = entries[i];
                  return (
                    <li key={n} className="soc-spot" data-slot={n} data-filled={Boolean(entry)} data-reward={n === STAMPS_FOR_REWARD || undefined}>
                      {!entry && <span className="soc-spot-empty">{n === STAMPS_FOR_REWARD ? "On us" : ""}</span>}
                      {entry && (
                        <span role="img" aria-label={`Stamp ${n}: ${entry.item}, ${stampDate(entry.date)}`} className="soc-seal-wrap">
                          <WaxSeal tilt={stampTilt(i, card.redeemed)} pressing={n === just} sizes="(max-width: 519px) 64px, 88px" className="soc-seal" testId={`stamp-${n}`} />
                        </span>
                      )}
                    </li>
                  );
                })}
              </ol>
              <dl className="soc-meta">
                <div>
                  <dt>Member</dt>
                  <dd className="soc-holder soc-foil" data-testid="society-holder">
                    {holder || "Your name"}
                  </dd>
                </div>
                <div>
                  <dt>No.</dt>
                  <dd data-testid="society-number">{number}</dd>
                </div>
              </dl>
            </div>

            {/* the back: the reward */}
            <div className="soc-face soc-back" inert={!turned} data-testid={turned ? "ticket" : undefined}>
              <div className="soc-ticket">
                <p className="soc-kicker">The ŚOLE Society · Reward</p>
                <p className="soc-ticket-title cond soc-foil">Your eighth one&rsquo;s on us.</p>
                <p className="soc-ticket-line">Eight stamps, well earned. Show this at the counter.</p>
                <Button onClick={redeemTicket} data-testid="redeem">
                  Redeem
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {enjoy && card.stamps === 0 && (
        <p className="soc-enjoy" role="status" data-testid="redeem-message">
          Enjoy. A fresh card is ready.
        </p>
      )}

      <div className="soc-tier" data-testid="tier-progress">
        <span className="soc-tier-bar" aria-hidden="true">
          <i style={{ ["--p" as string]: progress.progress }} />
        </span>
        <p className="soc-tier-line" data-testid="tier-line">
          {progress.line}
        </p>
        <p className="soc-tier-perk" data-testid="tier-perk">
          <span>{tierInfo(shownTier).name}:</span> {tierInfo(shownTier).perk} <i>(demo)</i>
        </p>
      </div>

      {redeemError && (
        <p className="field-error soc-redeem-error" role="alert" data-testid="redeem-error">
          {redeemError}
        </p>
      )}

      {live && !account && (
        <p className="soc-signin note" data-testid="society-sign-in">
          <Link className="text-link" href="/login/?next=/society/">Sign in or join</Link> to collect stamps: one with every order.
        </p>
      )}

      {/* demo (?demo=1 only): one row of small buttons under the card (live: stamps come from orders, so none) */}
      {tooling && (
      <div className="soc-quick" role="group" aria-label="Demo" data-testid="demo-row">
        <span className="soc-quick-label">Demo</span>
        <button type="button" className="soc-quick-btn" onClick={() => (ready ? demo(() => societyActions.addVisits(1)) : addVisit())} disabled={busy} data-testid="demo-plus-one">
          +1 stamp
        </button>
        <button type="button" className="soc-quick-btn" onClick={() => demo(() => societyActions.addVisits(5))} disabled={busy} data-testid="demo-plus-five">
          +5
        </button>
        <button type="button" className="soc-quick-btn" onClick={() => demo(societyActions.reset)} disabled={busy} data-testid="demo-reset">
          Reset
        </button>
      </div>
      )}

      <WalletPass name={holder} number={number} stamps={card.stamps} of={STAMPS_FOR_REWARD} tier={shownTier} />

      {/* demo tools (?demo=1 only): tucked into the corner, closed until asked for (not in live mode) */}
      {tooling && (
      <div className="soc-demo" data-open={tools || undefined}>
        <div id="soc-demo-panel" className="soc-demo-panel" hidden={!tools}>
          <div className="soc-tools">
            <Button arrow={false} onClick={addVisit} disabled={ready || busy} data-testid="add-stamp">
              Add a visit
            </Button>
            <Button variant="secondary" onClick={() => demo(societyActions.undo)} disabled={card.stamps === 0 || busy} data-testid="undo-stamp">
              Undo
            </Button>
            <Button variant="secondary" onClick={() => demo(societyActions.reset)} disabled={busy} data-testid="reset-card">
              Reset
            </Button>
            <Button variant="secondary" onClick={() => demo(() => societyActions.load(7))} disabled={busy} data-testid="load-seven">
              Load 7/8
            </Button>
            <Button variant="secondary" onClick={() => demo(() => societyActions.loadVisits(16))} disabled={busy} data-testid="load-gold">
              Load Gold
            </Button>
            <Button variant="secondary" onClick={() => demo(() => societyActions.loadVisits(40))} disabled={busy} data-testid="load-noir">
              Load Noir
            </Button>
          </div>
          <p className="note soc-tools-note">
            Stamps are saved in this browser only. <span data-testid="redeemed-count">Coffees redeemed: {card.redeemed}</span>. {site.society.sub.split(". ")[0]}; {societyRules.stampsForReward} stamps, a {societyRules.reward}.
          </p>
        </div>
        <button type="button" className="soc-demo-toggle" aria-expanded={tools} aria-controls="soc-demo-panel" onClick={() => setTools((open) => !open)} data-testid="demo-tools">
          Demo tools
        </button>
      </div>
      )}
    </div>
  );
}

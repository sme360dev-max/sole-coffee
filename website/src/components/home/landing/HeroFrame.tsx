/** The hero's art-deco gold frame with its corner labels, drawn in CSS/SVG. */
type S = Readonly<Record<string, string>>;

/** a stepped art-deco corner (two hairlines, 5px apart, as the frame), a fan and a diamond */
function Corner({ s, at }: { s: S; at: "tl" | "tr" | "bl" | "br" }) {
  return (
    <svg className={s.frameCorner} data-at={at} viewBox="0 0 28 28" aria-hidden="true">
      <path d="M28 .5H12v4H4.5V12H.5v16" strokeWidth="1" />
      <path d="M28 5.5H17v4H9.5V17h-4v11" strokeWidth="0.5" />
      <path d="M22.5 9.5A13 13 0 0 1 9.5 22.5" strokeWidth="0.5" />
      <path className={s.frameDiamond} d="M14.2 11.6l2.6 2.6-2.6 2.6-2.6-2.6z" />
    </svg>
  );
}

/** one stretch of the double line */
function Rail({ s, from, fixed }: { s: S; from: "start" | "end"; fixed?: boolean }) {
  return <span className={s.frameRail} data-from={from} data-fixed={fixed || undefined} />;
}

export type FrameLabels = { tl: string; tr: string; bl: string; br: string };

/**
 * A thin double gold frame inset from the hero's edges, with stepped corners, and a small label
 * on the line at each corner (the line breaks where the label sits).
 */
export function Frame({ s, labels }: { s: S; labels: FrameLabels }) {
  return (
    <div className={s.frame} aria-hidden="true" data-frame="">
      <Corner s={s} at="tl" />
      <Corner s={s} at="tr" />
      <Corner s={s} at="bl" />
      <Corner s={s} at="br" />
      <div className={s.frameEdge} data-edge="top">
        <Rail s={s} from="start" fixed />
        <span className={s.frameLabel}>{labels.tl}</span>
        <Rail s={s} from="start" />
        <Rail s={s} from="end" />
        <span className={s.frameLabel} data-phone-hide="">{labels.tr}</span>
        <Rail s={s} from="end" fixed />
      </div>
      <div className={s.frameEdge} data-edge="bottom">
        <Rail s={s} from="start" fixed />
        <span className={s.frameLabel} data-phone-hide="">{labels.bl}</span>
        <Rail s={s} from="start" />
        <Rail s={s} from="end" />
        <span className={s.frameLabel}>{labels.br}</span>
        <Rail s={s} from="end" fixed />
      </div>
      <div className={s.frameEdge} data-edge="left">
        <Rail s={s} from="start" />
        <Rail s={s} from="end" />
      </div>
      <div className={s.frameEdge} data-edge="right">
        <Rail s={s} from="start" />
        <Rail s={s} from="end" />
      </div>
    </div>
  );
}

"use client";

/* Live demos for Photo Viewer, each a different place photos open from: a trip's album, photos a friend sent in
   a chat (they open over the whole thread), the mosaic at the top of a place to stay, and receipts on an expense
   claim, tall paper rather than photos, so the open shape follows what's in it. */

import type { CSSProperties } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { StarIcon } from "@hugeicons/core-free-icons";
import { PhotoViewer, type Photo } from "../../../components/photo-viewer/photo-viewer";
import { DemoStage } from "../_shell/demo-stage";
import { DemoFrame } from "../_shell/demo-frame";
import { LISBON } from "./lisbon";
import "./photo-viewer.css";

const by = (file: string) => LISBON.find((p) => p.file === file)!;
// "brief" leaves the area out, for a narrow viewer: the credit is read whole rather than cut off
const photo = (file: string, brief = false): Photo => {
  const p = by(file);
  return {
    src: `/demos/lisbon/${p.file}.webp`, alt: p.alt, width: 640, height: 480,
    caption: <><span className="font-medium">{p.place}</span><span className="text-muted">{brief ? "" : ` · ${p.area}`} · Photo: {p.by}</span></>,
  };
};

/* ---- a trip's album ---- */

const TRIP = ["tram", "harbour", "bookstall", "bridge", "castle", "viewpoint", "belem", "alfama"].map((f) => photo(f));
function Album({ columns = 3 }: { columns?: number }) {
  return (
    <PhotoViewer photos={TRIP} columns={columns} aria-label="Lisbon, May" className={`${columns === 3 ? "album " : ""}w-full max-w-[560px] rounded-2xl`}
      style={{ "--gk-photo-viewer-thumb-ratio": "4 / 3" } as CSSProperties}>
      {(thumbs) => <DemoFrame heading="Lisbon, May" status="8 photos">{thumbs}</DemoFrame>}
    </PhotoViewer>
  );
}

/* ---- photos a friend sent: they open over the whole thread ---- */

const SENT = ["bookstall", "tram", "harbour"].map((f) => photo(f, true));
const bubble = "max-w-[80%] rounded-2xl px-3 py-2 text-sm leading-snug";
function Chat() {
  return (
    <PhotoViewer photos={SENT} columns={3} aria-label="Photos from Inês" className="w-full max-w-[440px] rounded-2xl"
      style={{ "--gk-photo-viewer-radius": "6px", "--gk-photo-viewer-gap": "4px" } as CSSProperties}>
      {(thumbs) => (
        <DemoFrame heading="Inês" status="Online">
          <div className="flex flex-col gap-2">
            <div className={`${bubble} self-end`} style={{ background: "var(--gk-color-accent)", color: "var(--gk-color-accent-contrast)" }}>
              How was the walk up to Graça?
            </div>
            <div className={`${bubble} self-start bg-bg`}>Worth every step. Found your bookstall too, and the 28 finally came</div>
            <div className="w-[78%] self-start rounded-2xl bg-bg p-1">{thumbs}</div>
            <div className={`${bubble} self-end`} style={{ background: "var(--gk-color-accent)", color: "var(--gk-color-accent-contrast)" }}>
              That sunrise one is unreal
            </div>
            <div className={`${bubble} self-start bg-bg`}>Up at 6 for it. Sending the rest tonight</div>
          </div>
        </DemoFrame>
      )}
    </PhotoViewer>
  );
}

/* ---- the mosaic at the top of a place to stay: one big, four small ---- */

const STAY = ["alfama", "viewpoint", "castle", "belem", "bridge"].map((f) => photo(f));
function Stay() {
  return (
    <PhotoViewer photos={STAY} columns={3} aria-label="Photos of the flat and around" className="stay w-full max-w-[560px] rounded-2xl">
      {(thumbs) => (
        <DemoFrame heading="Flat in Alfama" status="€92 a night">
          {thumbs}
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="text-muted">2 guests · 1 bedroom · river view</span>
            <span className="flex items-center gap-1 font-medium"><HugeiconsIcon icon={StarIcon} size={14} strokeWidth={2} /> 4.9</span>
          </div>
        </DemoFrame>
      )}
    </PhotoViewer>
  );
}

/* ---- receipts on an expense claim: tall paper, shown whole, so nothing's cut off a total ---- */

function receipt(shop: string, when: string, lines: [string, string][], total: string) {
  const W = 300, rows = lines.map(([a, b], i) =>
    `<text x="24" y="${150 + i * 26}">${a}</text><text x="${W - 24}" y="${150 + i * 26}" text-anchor="end">${b}</text>`).join("");
  const H = 420, y = H - 118;   // every receipt is the same paper, its total at the foot, so a thumbnail shows it whole
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="ui-monospace,Menlo,monospace" font-size="14" fill="#26262a">`
    + `<rect width="${W}" height="${H}" fill="#fbfaf6"/>`
    + `<text x="${W / 2}" y="56" text-anchor="middle" font-size="19" font-weight="700">${shop}</text>`
    + `<text x="${W / 2}" y="84" text-anchor="middle" fill="#6b6b72">${when}</text>`
    + `<line x1="24" x2="${W - 24}" y1="114" y2="114" stroke="#26262a" stroke-dasharray="4 4"/>${rows}`
    + `<line x1="24" x2="${W - 24}" y1="${y}" y2="${y}" stroke="#26262a" stroke-dasharray="4 4"/>`
    + `<text x="24" y="${y + 36}" font-weight="700" font-size="16">TOTAL</text><text x="${W - 24}" y="${y + 36}" text-anchor="end" font-weight="700" font-size="16">${total}</text>`
    + `<text x="${W / 2}" y="${H - 28}" text-anchor="middle" fill="#6b6b72" font-size="12">obrigado</text></svg>`;
  return { src: `data:image/svg+xml,${encodeURIComponent(svg)}`, width: W, height: H };
}
const CLAIM: { what: string; amount: string; photo: Photo }[] = [
  { what: "Taxi to the airport", amount: "€18.40", photo: { ...receipt("TAXIS LISBOA", "12 May · 06:40", [["Fare", "€16.40"], ["Luggage", "€2.00"]], "€18.40"), alt: "Taxi receipt, €18.40" } },
  { what: "Team dinner", amount: "€146.00", photo: { ...receipt("TASCA DO CHICO", "13 May · 21:15", [["Bacalhau x4", "€72.00"], ["Caldo verde x4", "€18.00"], ["Vinho verde x2", "€38.00"], ["Pastéis x4", "€10.00"], ["Água x2", "€8.00"]], "€146.00"), alt: "Restaurant receipt, €146.00" } },
  { what: "Coworking day pass", amount: "€25.00", photo: { ...receipt("SECOND HOME", "14 May", [["Day pass", "€25.00"]], "€25.00"), alt: "Coworking receipt, €25.00" } },
];
function Receipts() {
  return (
    <PhotoViewer photos={CLAIM.map((c) => ({ ...c.photo, caption: `${c.what} · ${c.amount}` }))} columns={3} aria-label="Receipts"
      className="receipts w-full max-w-[460px] rounded-2xl"
      style={{ "--gk-photo-viewer-thumb-ratio": "5 / 7", "--gk-photo-viewer-radius": "6px", "--gk-photo-viewer-gap": "10px" } as CSSProperties}>
      {(thumbs) => (
        <DemoFrame heading="Lisbon offsite" status="3 receipts">
          <ul className="flex flex-col gap-2 text-sm">
            {CLAIM.map((c) => (
              <li key={c.what} className="flex justify-between gap-3"><span>{c.what}</span><span className="font-mono tabular-nums">{c.amount}</span></li>
            ))}
            <li className="flex justify-between gap-3 border-t border-line pt-2 font-semibold"><span>Total</span><span className="font-mono tabular-nums">€189.40</span></li>
          </ul>
          {thumbs}
        </DemoFrame>
      )}
    </PhotoViewer>
  );
}

/* on the overview, two rows of four, so the card sits with the rest */
export function Hero() {
  return <Album columns={4} />;
}

export function Demos() {
  return (
    <DemoStage tall roomy scenes={[
      { name: "Album", demo: <Album /> },
      { name: "Chat", demo: <Chat /> },
      { name: "Stay", demo: <Stay /> },
      { name: "Receipts", demo: <Receipts /> },
    ]} />
  );
}

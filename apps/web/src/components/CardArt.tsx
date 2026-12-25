import { useId } from "react";
import type { Shot } from "@snaprevive/shared";

type ArtKind = "hotel" | "notice" | "ride" | "food" | "logistics" | "invoice";

function kindOf(shot: Shot): ArtKind {
  const text = `${shot.title} ${shot.summary} ${shot.tags.join(" ")}`;
  if (/酒店|住宿|宾馆|入住/.test(text)) return "hotel";
  if (/快递|物流|顺丰|运单/.test(text)) return "logistics";
  if (/通知|公告|课程|班级|报告/.test(text)) return "notice";
  if (/餐饮|餐费|招待|食物|饭店/.test(text)) return "food";
  if (/滴滴|交通|车票|行程|打车/.test(text)) return "ride";
  return "invoice";
}

/** 每张资料卡的"灵魂画面"：按内容类型生成的 SVG 插画，不依赖原图。 */
export function CardArt({ shot }: { shot: Shot }) {
  const uid = useId().replace(/:/g, "");
  const kind = kindOf(shot);
  const svg = ART[kind]
    .replaceAll('id="', `id="${uid}-`)
    .replaceAll("url(#", `url(#${uid}-`);
  return <div className="poster-art" dangerouslySetInnerHTML={{ __html: svg }} />;
}

const ART: Record<ArtKind, string> = {
  hotel: `<svg viewBox="0 0 246 126" preserveAspectRatio="xMidYMid slice">
    <defs><linearGradient id="hs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2e1065"/><stop offset="1" stop-color="#7c3aed"/></linearGradient>
    <radialGradient id="hm" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff7cc"/><stop offset=".55" stop-color="#fde047"/><stop offset="1" stop-color="#fbbf24" stop-opacity="0"/></radialGradient></defs>
    <rect width="246" height="126" fill="url(#hs)"/>
    <circle cx="196" cy="30" r="26" fill="url(#hm)"/><circle cx="196" cy="30" r="11" fill="#fff7cc"/>
    <g fill="#fde047" opacity=".9"><circle cx="34" cy="24" r="1.3"/><circle cx="70" cy="14" r="1"/><circle cx="110" cy="30" r="1.2"/><circle cx="150" cy="16" r="1"/></g>
    <rect x="52" y="46" width="60" height="80" rx="4" fill="#1c0f38"/><rect x="118" y="66" width="42" height="60" rx="4" fill="#241245"/>
    <g fill="#fcd34d">${[0,1,2,3].map(r=>[0,1,2].map(c=>`<rect x="${60+c*17}" y="${54+r*17}" width="8" height="9" rx="1" opacity="${(r+c)%3?".95":".25"}"/>`).join("")).join("")}</g>
    <g fill="#a78bfa" opacity=".8">${[0,1,2].map(r=>`<rect x="126" y="${74+r*16}" width="26" height="7" rx="1"/>`).join("")}</g>
    <path d="M0 118 Q60 106 123 118 T246 114 V126 H0Z" fill="#160b2e"/>
  </svg>`,
  notice: `<svg viewBox="0 0 246 126" preserveAspectRatio="xMidYMid slice">
    <defs><linearGradient id="ns" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1e1b4b"/><stop offset="1" stop-color="#6d28d9"/></linearGradient></defs>
    <rect width="246" height="126" fill="url(#ns)"/>
    <circle cx="200" cy="24" r="40" fill="#a78bfa" opacity=".12"/>
    <g transform="translate(123 62)">
      <circle r="34" fill="none" stroke="#c4b5fd" stroke-opacity=".25" stroke-dasharray="3 5"/>
      <path d="M0-26 C-15-26-22-15-22-4 C-22 8-28 12-28 12 H28 C28 12 22 8 22-4 C22-15 15-26 0-26Z" fill="#a78bfa"/>
      <path d="M-8 18 C-8 26 8 26 8 18" fill="#8b5cf6"/><circle cx="0" cy="-30" r="4" fill="#fde047"/>
    </g>
    <g stroke="#fcd34d" stroke-width="2" stroke-linecap="round"><path d="M60 40v10M55 45h10"/><path d="M186 84v8M182 88h8"/></g>
    <rect x="26" y="96" width="120" height="5" rx="2.5" fill="#c4b5fd" opacity=".35"/>
    <rect x="26" y="107" width="80" height="5" rx="2.5" fill="#c4b5fd" opacity=".2"/>
  </svg>`,
  ride: `<svg viewBox="0 0 246 126" preserveAspectRatio="xMidYMid slice">
    <defs><linearGradient id="rs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#052e2b"/><stop offset="1" stop-color="#0f766e"/></linearGradient></defs>
    <rect width="246" height="126" fill="url(#rs)"/>
    <circle cx="40" cy="26" r="18" fill="#fde047" opacity=".18"/><circle cx="40" cy="26" r="8" fill="#fef3c7"/>
    <path d="M0 96 H246" stroke="#134e4a" stroke-width="26"/>
    <path d="M0 96 H246" stroke="#a7f3d0" stroke-width="2" stroke-dasharray="14 12" opacity=".7"/>
    <g transform="translate(96 66)">
      <rect x="-42" y="0" width="88" height="22" rx="9" fill="#34d399"/>
      <path d="M-28 0 L-18-16 H16 L28 0Z" fill="#6ee7b7"/>
      <rect x="-14" y="-12" width="12" height="10" rx="2" fill="#052e2b"/><rect x="2" y="-12" width="12" height="10" rx="2" fill="#052e2b"/>
      <circle cx="-24" cy="24" r="9" fill="#022c22"/><circle cx="-24" cy="24" r="4" fill="#a7f3d0"/>
      <circle cx="26" cy="24" r="9" fill="#022c22"/><circle cx="26" cy="24" r="4" fill="#a7f3d0"/>
    </g>
    <g fill="#a7f3d0" opacity=".5"><rect x="180" y="40" width="42" height="4" rx="2"/><rect x="188" y="50" width="30" height="4" rx="2"/></g>
  </svg>`,
  food: `<svg viewBox="0 0 246 126" preserveAspectRatio="xMidYMid slice">
    <defs><linearGradient id="fs" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3b0a2e"/><stop offset="1" stop-color="#9d174d"/></linearGradient></defs>
    <rect width="246" height="126" fill="url(#fs)"/>
    <circle cx="123" cy="76" r="46" fill="#fbcfe8" opacity=".12"/>
    <ellipse cx="123" cy="82" rx="52" ry="16" fill="#fce7f3"/><ellipse cx="123" cy="78" rx="40" ry="11" fill="#f9a8d4"/>
    <path d="M100 74 Q123 58 146 74" stroke="#be185d" stroke-width="4" fill="none" stroke-linecap="round"/>
    <g stroke="#fdf2f8" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".85">
      <path d="M108 44 C104 36 112 34 108 26"/><path d="M124 40 C120 32 128 30 124 22"/><path d="M140 44 C136 36 144 34 140 26"/>
    </g>
    <g fill="#fde047"><circle cx="52" cy="34" r="1.6"/><circle cx="196" cy="52" r="1.6"/><circle cx="206" cy="26" r="1.2"/></g>
    <rect x="176" y="86" width="46" height="26" rx="4" fill="#fff7ed" opacity=".92"/>
    <rect x="182" y="92" width="30" height="3" rx="1.5" fill="#9d174d" opacity=".6"/><rect x="182" y="99" width="22" height="3" rx="1.5" fill="#9d174d" opacity=".4"/>
  </svg>`,
  logistics: `<svg viewBox="0 0 246 126" preserveAspectRatio="xMidYMid slice">
    <defs><linearGradient id="ls" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#172554"/><stop offset="1" stop-color="#1d4ed8"/></linearGradient></defs>
    <rect width="246" height="126" fill="url(#ls)"/>
    <path d="M28 92 C70 92 70 40 120 40 S190 78 218 62" stroke="#93c5fd" stroke-width="2" stroke-dasharray="5 6" fill="none" opacity=".8"/>
    <circle cx="28" cy="92" r="5" fill="#bfdbfe"/><circle cx="218" cy="62" r="6" fill="#fde047"/>
    <g transform="translate(122 74)">
      <path d="M-34-16 L0-30 L34-16 V18 L0 32 L-34 18Z" fill="#fbbf24"/>
      <path d="M-34-16 L0-2 L34-16" stroke="#b45309" stroke-width="2" fill="none"/>
      <path d="M0-2 V32" stroke="#b45309" stroke-width="2"/><path d="M0-30 L0-2" stroke="#fde68a" stroke-width="6"/>
    </g>
    <g fill="#bfdbfe" opacity=".6"><circle cx="52" cy="26" r="1.4"/><circle cx="196" cy="100" r="1.4"/><circle cx="90" cy="18" r="1.2"/></g>
  </svg>`,
  invoice: `<svg viewBox="0 0 246 126" preserveAspectRatio="xMidYMid slice">
    <defs><linearGradient id="is" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#111827"/><stop offset="1" stop-color="#6d28d9"/></linearGradient></defs>
    <rect width="246" height="126" fill="url(#is)"/>
    <circle cx="196" cy="30" r="34" fill="#a78bfa" opacity=".14"/>
    <g transform="translate(80 18) rotate(-6)">
      <rect width="86" height="104" rx="6" fill="#f5f3ff"/>
      <rect x="10" y="12" width="46" height="6" rx="3" fill="#7c3aed"/>
      <rect x="10" y="28" width="66" height="4" rx="2" fill="#c4b5fd"/><rect x="10" y="38" width="58" height="4" rx="2" fill="#c4b5fd"/>
      <rect x="10" y="48" width="66" height="4" rx="2" fill="#ddd6fe"/>
      <rect x="10" y="66" width="40" height="10" rx="3" fill="#fbbf24"/>
      <circle cx="62" cy="84" r="12" fill="none" stroke="#dc2626" stroke-width="2" opacity=".65"/>
      <path d="M56 84 l5 5 l8-10" stroke="#dc2626" stroke-width="2" fill="none" opacity=".65"/>
    </g>
    <g fill="#fde047"><circle cx="36" cy="30" r="1.5"/><circle cx="210" cy="80" r="1.5"/><circle cx="200" cy="102" r="1.2"/></g>
  </svg>`,
};

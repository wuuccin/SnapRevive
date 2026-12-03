import { useId } from "react";

/** 相册图标贴纸 —— 纯内联 SVG，三张叠放的照片 + 魔法光晕 */
export function AlbumSticker({ size = 150 }: { size?: number }) {
  const raw = useId().replace(/:/g, "");
  const id = (name: string) => `${raw}-${name}`;
  const url = (name: string) => `url(#${raw}-${name})`;

  return (
    <svg width={size} height={size} viewBox="0 0 120 120" fill="none" role="img" aria-label="相册">
      <defs>
        <radialGradient id={id("glow")} cx="50%" cy="48%" r="52%">
          <stop offset="0%" stopColor="#fde047" stopOpacity="0.32" />
          <stop offset="45%" stopColor="#a78bfa" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
        </radialGradient>

        <linearGradient id={id("sky")} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ddd6fe" />
          <stop offset="45%" stopColor="#a78bfa" />
          <stop offset="100%" stopColor="#6d28d9" />
        </linearGradient>

        <linearGradient id={id("hill")} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#5b21b6" />
          <stop offset="100%" stopColor="#2e1065" />
        </linearGradient>

        <radialGradient id={id("sun")} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff7cc" />
          <stop offset="55%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
        </radialGradient>

        <linearGradient id={id("frame")} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#e9e3ff" />
        </linearGradient>

        <filter id={id("blur")} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="5" />
        </filter>

        <clipPath id={id("inner")}>
          <rect x="30" y="36" width="62" height="44" rx="5" />
        </clipPath>
      </defs>

      {/* 光晕 */}
      <circle cx="60" cy="58" r="50" fill={url("glow")} filter={url("blur")} />

      {/* 底层照片（旋转 -12°） */}
      <g transform="rotate(-12 64 62)">
        <rect x="34" y="36" width="62" height="50" rx="7" fill="#26124a" stroke="#7c3aed" strokeOpacity="0.6" />
      </g>

      {/* 中层照片（旋转 10°） */}
      <g transform="rotate(10 64 62)">
        <rect x="30" y="36" width="64" height="50" rx="7" fill="#1c0f38" stroke="#8b5cf6" strokeOpacity="0.5" />
      </g>

      {/* 顶层照片 */}
      <g>
        <rect x="26" y="32" width="70" height="56" rx="8" fill={url("frame")} stroke="#ddd6fe" strokeWidth="1" />

        {/* 画面 */}
        <g clipPath={url("inner")}>
          <rect x="30" y="36" width="62" height="44" rx="5" fill={url("sky")} />
          <circle cx="82" cy="47" r="5.5" fill={url("sun")} />
          <path
            d="M30 74 L46 58 L58 70 L68 54 L92 76 L92 80 L30 80 Z"
            fill={url("hill")}
          />
          <path d="M30 78 L44 70 L54 77 L62 72 L92 80 L30 80 Z" fill="#2e1065" opacity="0.75" />
          <circle cx="45" cy="45" r="1" fill="#ffffff" opacity="0.9" />
          <circle cx="52" cy="50" r="0.7" fill="#ffffff" opacity="0.7" />
        </g>

        {/* 底部标题线 */}
        <rect x="34" y="82.5" width="30" height="2.6" rx="1.3" fill="#b8a9fc" opacity="0.8" />
        <rect x="68" y="82.5" width="12" height="2.6" rx="1.3" fill="#fcd34d" opacity="0.8" />
      </g>

      {/* 金色角落点缀 */}
      <path d="M24 26 L24 34 M24 26 L32 26" stroke="#fcd34d" strokeWidth="2" strokeLinecap="round" opacity="0.9" />
      <path d="M96 90 L96 82 M96 90 L88 90" stroke="#fcd34d" strokeWidth="2" strokeLinecap="round" opacity="0.7" />

      {/* 漂浮星屑 */}
      <g fill="#fde047">
        <path
          className="animate-twinkle"
          d="M0 -4 L1 -1 L4 0 L1 1 L0 4 L-1 1 L-4 0 L-1 -1 Z"
          transform="translate(96 28)"
          opacity="0.9"
        />
        <path
          className="animate-twinkle"
          style={{ animationDelay: "1.4s" }}
          d="M0 -2.6 L0.7 -0.7 L2.6 0 L0.7 0.7 L0 2.6 L-0.7 0.7 L-2.6 0 L-0.7 -0.7 Z"
          transform="translate(22 86)"
          opacity="0.75"
        />
      </g>
    </svg>
  );
}

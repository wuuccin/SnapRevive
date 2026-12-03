import { useId } from "react";

/**
 * 水晶球贴纸 —— 纯内联 SVG。
 * 通过多层径向渐变 + 边缘反光 + 双高光 + 内部旋转星云 + 金属底座 + 地面投影，
 * 营造玻璃球体的体积感（非纯平面插画）。
 */
export function CrystalBall({ size = 96 }: { size?: number }) {
  const raw = useId().replace(/:/g, "");
  const id = (name: string) => `${raw}-${name}`;
  const url = (name: string) => `url(#${raw}-${name})`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      role="img"
      aria-label="记忆水晶球"
    >
      <defs>
        {/* 玻璃球体主渐变：左上高光 → 右下深紫 */}
        <radialGradient id={id("glass")} cx="36%" cy="30%" r="78%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="14%" stopColor="#ece6ff" stopOpacity="0.82" />
          <stop offset="34%" stopColor="#c4b5fd" stopOpacity="0.5" />
          <stop offset="58%" stopColor="#8b5cf6" stopOpacity="0.62" />
          <stop offset="80%" stopColor="#5b21b6" stopOpacity="0.84" />
          <stop offset="100%" stopColor="#1a1030" stopOpacity="0.97" />
        </radialGradient>

        {/* 外发光 */}
        <radialGradient id={id("glow")} cx="50%" cy="46%" r="52%">
          <stop offset="0%" stopColor="#fde047" stopOpacity="0.4" />
          <stop offset="38%" stopColor="#a78bfa" stopOpacity="0.2" />
          <stop offset="72%" stopColor="#8b5cf6" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
        </radialGradient>

        {/* 球内星云 A（紫） */}
        <radialGradient id={id("nebA")} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#f5f0ff" stopOpacity="0.9" />
          <stop offset="45%" stopColor="#a78bfa" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#7c3aed" stopOpacity="0" />
        </radialGradient>

        {/* 球内星云 B（金） */}
        <radialGradient id={id("nebB")} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fde047" stopOpacity="0.85" />
          <stop offset="50%" stopColor="#fbbf24" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
        </radialGradient>

        {/* 球体边缘暗化，增加球形体积 */}
        <radialGradient id={id("shade")} cx="50%" cy="50%" r="50%">
          <stop offset="52%" stopColor="#0a0617" stopOpacity="0" />
          <stop offset="88%" stopColor="#0a0617" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#0a0617" stopOpacity="0.62" />
        </radialGradient>

        {/* 边缘反光 */}
        <linearGradient id={id("rim")} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="45%" stopColor="#ffffff" stopOpacity="0.05" />
          <stop offset="72%" stopColor="#ddd6fe" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.35" />
        </linearGradient>

        {/* 金属底座 */}
        <linearGradient id={id("metal")} x1="0%" y1="0%" x2="60%" y2="100%">
          <stop offset="0%" stopColor="#fef3c7" />
          <stop offset="30%" stopColor="#fcd34d" />
          <stop offset="55%" stopColor="#f59e0b" />
          <stop offset="80%" stopColor="#b45309" />
          <stop offset="100%" stopColor="#78350f" />
        </linearGradient>

        {/* 星点 */}
        <radialGradient id={id("star")} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="60%" stopColor="#fef9c3" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#fde047" stopOpacity="0" />
        </radialGradient>

        <filter id={id("blur1")} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="1.2" />
        </filter>
        <filter id={id("blur2")} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="2" />
        </filter>
        <filter id={id("blur5")} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="5" />
        </filter>

        <clipPath id={id("clip")}>
          <circle cx="60" cy="50" r="35" />
        </clipPath>
      </defs>

      {/* 外发光 */}
      <circle cx="60" cy="50" r="52" fill={url("glow")} filter={url("blur5")} />

      {/* 地面投影 */}
      <ellipse cx="60" cy="100" rx="30" ry="6" fill="#000000" opacity="0.5" filter={url("blur5")} />

      {/* 金属底座 */}
      <ellipse cx="60" cy="94" rx="24" ry="6" fill="#24103f" />
      <path
        d="M40 86 L80 86 L73 96 L47 96 Z"
        fill={url("metal")}
        stroke="#fcd34d"
        strokeWidth="0.8"
        strokeOpacity="0.8"
      />
      <ellipse cx="60" cy="86" rx="20" ry="5.2" fill="#fde047" opacity="0.95" />
      <ellipse cx="60" cy="86" rx="20" ry="5.2" fill="none" stroke="#fef3c7" strokeWidth="0.8" opacity="0.7" />
      <ellipse cx="60" cy="86" rx="13" ry="3" fill="#fffbeb" opacity="0.7" />

      {/* 球体基础 */}
      <circle cx="60" cy="50" r="36" fill={url("glass")} />

      {/* 球内（裁剪） */}
      <g clipPath={url("clip")}>
        <circle cx="60" cy="50" r="35" fill={url("shade")} />

        {/* 缓慢旋转的星云 */}
        <g>
          <animateTransform
            attributeName="transform"
            type="rotate"
            from="0 60 50"
            to="360 60 50"
            dur="38s"
            repeatCount="indefinite"
          />
          <ellipse cx="50" cy="44" rx="17" ry="11" fill={url("nebA")} opacity="0.9" filter={url("blur2")} />
          <ellipse cx="71" cy="57" rx="14" ry="9" fill={url("nebB")} opacity="0.55" filter={url("blur2")} />
          <circle cx="44" cy="40" r="1.6" fill={url("star")} />
          <circle cx="66" cy="47" r="1.2" fill={url("star")} />
          <circle cx="55" cy="60" r="1" fill="#ffffff" opacity="0.85" />
          <circle cx="75" cy="44" r="0.9" fill="#fde047" opacity="0.9" />
        </g>

        {/* 底部金色反光 */}
        <ellipse cx="60" cy="78" rx="16" ry="6" fill="#fde047" opacity="0.22" filter={url("blur2")} />
        {/* 右下二次高光 */}
        <ellipse
          cx="74"
          cy="64"
          rx="7"
          ry="4"
          fill="#ddd6fe"
          opacity="0.28"
          filter={url("blur2")}
          transform="rotate(35 74 64)"
        />
      </g>

      {/* 边缘反光 */}
      <circle cx="60" cy="50" r="36" fill="none" stroke={url("rim")} strokeWidth="2" />
      <circle cx="60" cy="50" r="35.2" fill="none" stroke="#e9e3ff" strokeWidth="0.6" opacity="0.25" />

      {/* 主高光（左上） */}
      <ellipse
        cx="44"
        cy="33"
        rx="10.5"
        ry="6.2"
        fill="#ffffff"
        opacity="0.8"
        filter={url("blur1")}
        transform="rotate(-32 44 33)"
      />
      <circle cx="40" cy="30" r="2.2" fill="#ffffff" />
      <circle cx="52" cy="29" r="1.1" fill="#ffffff" opacity="0.7" />

      {/* 漂浮星屑 */}
      <g fill="#fde047">
        <path
          className="animate-twinkle"
          d="M0 -4 L1 -1 L4 0 L1 1 L0 4 L-1 1 L-4 0 L-1 -1 Z"
          transform="translate(22 30)"
          opacity="0.9"
        />
        <path
          className="animate-twinkle"
          style={{ animationDelay: "1.2s" }}
          d="M0 -3 L0.8 -0.8 L3 0 L0.8 0.8 L0 3 L-0.8 0.8 L-3 0 L-0.8 -0.8 Z"
          transform="translate(98 40)"
          opacity="0.8"
        />
        <path
          className="animate-twinkle"
          style={{ animationDelay: "2.4s" }}
          d="M0 -2.6 L0.7 -0.7 L2.6 0 L0.7 0.7 L0 2.6 L-0.7 0.7 L-2.6 0 L-0.7 -0.7 Z"
          transform="translate(30 78)"
          opacity="0.7"
        />
      </g>
    </svg>
  );
}

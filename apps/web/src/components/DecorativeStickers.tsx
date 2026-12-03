// 背景装饰贴纸 —— 纯内联 SVG，零外部资源，零版权风险
// position: fixed + pointer-events: none + aria-hidden
// 全部用 CSS keyframes 驱动动效，GPU 友好
import type { ReactNode, CSSProperties } from "react";

// ===== SVG 贴纸资产 =====

/** 六边形水晶（半透明玻璃质感 + 高光） */
function CrystalSVG({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none">
      <defs>
        <linearGradient id={`cg-${size}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#4c1d95" stopOpacity="0.7" />
        </linearGradient>
        <linearGradient id={`ch-${size}`} x1="0%" y1="0%" x2="50%" y2="50%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points="20,2 36,12 36,28 20,38 4,28 4,12" fill={`url(#cg-${size})`} stroke="#c4b5fd" strokeWidth="1" strokeOpacity="0.6" />
      <polygon points="20,2 36,12 20,20 4,12" fill={`url(#ch-${size})`} />
      <line x1="20" y1="20" x2="12" y2="30" stroke="#ede9fe" strokeWidth="0.5" opacity="0.4" />
      <line x1="20" y1="20" x2="28" y2="32" stroke="#ede9fe" strokeWidth="0.5" opacity="0.4" />
    </svg>
  );
}

/** 菱形水晶（尖角 + 琥珀色） */
function DiamondSVG({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <defs>
        <linearGradient id={`dg-${size}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fde047" stopOpacity="0.95" />
          <stop offset="60%" stopColor="#fbbf24" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#b45309" stopOpacity="0.6" />
        </linearGradient>
      </defs>
      <polygon points="16,2 30,16 16,30 2,16" fill={`url(#dg-${size})`} stroke="#fcd34d" strokeWidth="1" strokeOpacity="0.8" />
      <line x1="16" y1="2" x2="16" y2="30" stroke="#ffffff" strokeWidth="0.5" opacity="0.5" />
      <line x1="2" y1="16" x2="30" y2="16" stroke="#ffffff" strokeWidth="0.5" opacity="0.3" />
    </svg>
  );
}

/** 五芒星（发光 + 金色） */
function StarSVG({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <defs>
        <radialGradient id={`sg-${size}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.85" />
        </radialGradient>
      </defs>
      <polygon
        points="16,2 19.5,12 30,12.5 21.5,19.5 24.5,30 16,23.5 7.5,30 10.5,19.5 2,12.5 12.5,12"
        fill={`url(#sg-${size})`} stroke="#fcd34d" strokeWidth="0.8" strokeLinejoin="round"
      />
    </svg>
  );
}

/** 八芒星（紫 + 更密的光线） */
function SparkSVG({ size = 24, color = "#a78bfa" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="3" fill={color} />
      <line x1="12" y1="0" x2="12" y2="24" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
      <line x1="0" y1="12" x2="24" y2="12" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
      <line x1="4.9" y1="4.9" x2="19.1" y2="19.1" stroke={color} strokeWidth="0.9" strokeLinecap="round" opacity="0.8" />
      <line x1="19.1" y1="4.9" x2="4.9" y2="19.1" stroke={color} strokeWidth="0.9" strokeLinecap="round" opacity="0.8" />
    </svg>
  );
}

/** 弯月（深紫 + 淡紫描边） */
function MoonSVG({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none">
      <defs>
        <radialGradient id={`mg-${size}`} cx="30%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#ddd6fe" />
          <stop offset="60%" stopColor="#a78bfa" />
          <stop offset="100%" stopColor="#6d28d9" />
        </radialGradient>
      </defs>
      <path d="M18 3 A15 15 0 1 0 18 33 A11 11 0 1 1 18 3 Z" fill={`url(#mg-${size})`} stroke="#c4b5fd" strokeWidth="0.8" strokeOpacity="0.6" />
    </svg>
  );
}

/** 火元素符文 🜂 */
function RuneFireSVG({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="10" stroke="#fbbf24" strokeWidth="1" strokeOpacity="0.5" fill="none" />
      <path d="M12 6 L9 13 L12 11 L15 13 Z" fill="#fde047" opacity="0.7" />
      <path d="M8 16 L10 12 L12 14 Z" fill="#fbbf24" opacity="0.5" />
      <path d="M16 16 L14 12 L12 14 Z" fill="#fbbf24" opacity="0.5" />
    </svg>
  );
}

/** 水元素符文 🜄 */
function RuneWaterSVG({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="10" stroke="#a78bfa" strokeWidth="1" strokeOpacity="0.5" fill="none" />
      <path d="M5 10 Q8 7 11 10 T17 10" stroke="#c4b5fd" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      <path d="M5 14 Q8 11 11 14 T17 14" stroke="#a78bfa" strokeWidth="1.2" fill="none" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}

/** 小星点（发光圆点） */
function DotSVG({ size = 6, color = "#fde047" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 6 6">
      <circle cx="3" cy="3" r="2.5" fill={color} opacity="0.9" />
      <circle cx="3" cy="3" r="4" fill={color} opacity="0.2" />
    </svg>
  );
}

// ===== 新增几何形状 =====

/** 几何圆环（紫色 + 细描边） */
function RingSVG({ size = 40, color = "#a78bfa" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none">
      <circle cx="20" cy="20" r="18" stroke={color} strokeWidth="1" opacity="0.35" />
      <circle cx="20" cy="20" r="13" stroke={color} strokeWidth="0.8" opacity="0.25" strokeDasharray="2 3" />
      <circle cx="20" cy="20" r="8" stroke={color} strokeWidth="0.8" opacity="0.4" />
    </svg>
  );
}

/** 几何三角形（等边 + 渐变填充） */
function TriangleSVG({ size = 30, color = "#a78bfa" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 30 30" fill="none">
      <defs>
        <linearGradient id={`tr-${color.replace("#","")}-${size}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={color} stopOpacity="0.6" />
          <stop offset="100%" stopColor={color} stopOpacity="0.15" />
        </linearGradient>
      </defs>
      <polygon points="15,3 27,26 3,26" fill={`url(#tr-${color.replace("#","")}-${size})`} stroke={color} strokeWidth="1" strokeOpacity="0.7" />
      <polygon points="15,10 22,23 8,23" fill="none" stroke={color} strokeWidth="0.5" strokeOpacity="0.4" />
    </svg>
  );
}

/** 几何蜂窝（六边形 outline） */
function HexagonSVG({ size = 34, color = "#c4b5fd" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 34 34" fill="none">
      <polygon points="17,2 31,9 31,25 17,32 3,25 3,9" stroke={color} strokeWidth="1" strokeOpacity="0.5" fill="none" />
      <polygon points="17,7 26,11.5 26,22.5 17,27 8,22.5 8,11.5" stroke={color} strokeWidth="0.7" strokeOpacity="0.3" fill="none" />
    </svg>
  );
}

/** 十字准星（细线 + 中心点） */
function CrosshairSVG({ size = 28, color = "#a78bfa" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none">
      <line x1="0" y1="14" x2="28" y2="14" stroke={color} strokeWidth="0.6" strokeOpacity="0.5" />
      <line x1="14" y1="0" x2="14" y2="28" stroke={color} strokeWidth="0.6" strokeOpacity="0.5" />
      <circle cx="14" cy="14" r="6" stroke={color} strokeWidth="0.8" strokeOpacity="0.4" fill="none" />
      <circle cx="14" cy="14" r="1.5" fill={color} opacity="0.7" />
    </svg>
  );
}

/** 彗星（金色拖尾） */
function CometSVG({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size * 0.55} viewBox="0 0 48 26" fill="none">
      <defs>
        <linearGradient id={`com-${size}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#fde047" stopOpacity="0" />
          <stop offset="60%" stopColor="#fde047" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#fcd34d" stopOpacity="1" />
        </linearGradient>
      </defs>
      <path d="M2 13 Q14 8 30 13 Q14 18 2 13 Z" fill={`url(#com-${size})`} />
      <circle cx="42" cy="13" r="4" fill="#fde047" opacity="0.95" />
      <circle cx="42" cy="13" r="7" fill="#fde047" opacity="0.25" />
    </svg>
  );
}

/** 迷你星（5 角，小号密集用） */
function TinyStarSVG({ size = 12, color = "#fde047" }: { size?: number; color?: string }) {
  const p = 6;
  const outer = 5;
  const inner = 2;
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = ((Math.PI / 5) * i - Math.PI / 2);
    pts.push(`${p + r * Math.cos(a)},${p + r * Math.sin(a)}`);
  }
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" fill="none">
      <polygon points={pts.join(" ")} fill={color} opacity="0.85" />
    </svg>
  );
}

// ===== 贴纸配置（百分比定位） =====
type Sticker = {
  el: ReactNode;
  style: CSSProperties;
  anim: string;
  delay?: string;
};

// 统一的 drop-shadow 变量，减少重复
const purpleGlow = "drop-shadow(0 0 10px rgba(167,139,250,0.35))";
const goldGlow = "drop-shadow(0 0 10px rgba(253,224,71,0.3))";
const softPurpleGlow = "drop-shadow(0 0 6px rgba(167,139,250,0.2))";

const stickers: Sticker[] = [
  // ============== 大水晶 / 菱形 / 弯月（主锚点） ==============
  {
    el: <CrystalSVG size={60} />,
    style: { position: "fixed", top: "10%", left: "4%", zIndex: 0, opacity: 0.55, filter: purpleGlow },
    anim: "float 9s ease-in-out infinite, spin-slow 60s linear infinite",
  },
  {
    el: <MoonSVG size={56} />,
    style: { position: "fixed", top: "6%", right: "6%", zIndex: 0, opacity: 0.6, filter: purpleGlow },
    anim: "float-slow 16s ease-in-out infinite",
  },
  {
    el: <DiamondSVG size={42} />,
    style: { position: "fixed", top: "50%", left: "2%", zIndex: 0, opacity: 0.55, filter: goldGlow },
    anim: "float 11s ease-in-out infinite, spin-slow 72s linear infinite",
    delay: "0.8s",
  },
  {
    el: <StarSVG size={40} />,
    style: { position: "fixed", bottom: "12%", right: "3%", zIndex: 0, opacity: 0.55, filter: goldGlow },
    anim: "float 10s ease-in-out infinite",
    delay: "2s",
  },

  // ============== 符文（火 + 水 + 元素） ==============
  {
    el: <RuneFireSVG size={26} />,
    style: { position: "fixed", top: "28%", left: "2.5%", zIndex: 0, opacity: 0.55 },
    anim: "breathe 5s ease-in-out infinite",
    delay: "1.2s",
  },
  {
    el: <RuneWaterSVG size={26} />,
    style: { position: "fixed", bottom: "22%", right: "9%", zIndex: 0, opacity: 0.55 },
    anim: "breathe 6s ease-in-out infinite",
    delay: "0.5s",
  },

  // ============== 八芒星（密集 + 旋转） ==============
  { el: <SparkSVG size={30} />, style: { position: "fixed", top: "20%", right: "12%", zIndex: 0, opacity: 0.6 }, anim: "spin-slow 22s linear infinite, breathe 4s ease-in-out infinite" },
  { el: <SparkSVG size={22} />, style: { position: "fixed", bottom: "6%", right: "18%", zIndex: 0, opacity: 0.5 }, anim: "spin-slow 28s linear infinite, twinkle 3.5s ease-in-out infinite" },
  { el: <SparkSVG size={18} />, style: { position: "fixed", top: "70%", right: "15%", zIndex: 0, opacity: 0.4 }, anim: "spin-slow 36s linear infinite, twinkle 3s ease-in-out infinite", delay: "1s" },
  { el: <SparkSVG size={16} color="#fde047" />, style: { position: "fixed", top: "40%", right: "3%", zIndex: 0, opacity: 0.45 }, anim: "spin-slow 24s linear infinite", delay: "2.2s" },

  // ============== 几何圆环（魔法阵感） ==============
  { el: <RingSVG size={56} color="#a78bfa" />, style: { position: "fixed", top: "35%", left: "-1%", zIndex: 0, opacity: 0.3 }, anim: "spin-slow 40s linear infinite", delay: "0.3s" },
  { el: <RingSVG size={44} color="#c4b5fd" />, style: { position: "fixed", bottom: "38%", right: "-1%", zIndex: 0, opacity: 0.25 }, anim: "spin-slow 52s linear infinite reverse", delay: "1.5s" },

  // ============== 三角形（几何感） ==============
  { el: <TriangleSVG size={34} color="#a78bfa" />, style: { position: "fixed", top: "15%", left: "12%", zIndex: 0, opacity: 0.35 }, anim: "float 13s ease-in-out infinite, spin-slow 90s linear infinite" },
  { el: <TriangleSVG size={26} color="#fcd34d" />, style: { position: "fixed", bottom: "30%", left: "8%", zIndex: 0, opacity: 0.3 }, anim: "float-slow 15s ease-in-out infinite, spin-slow 60s linear infinite reverse", delay: "0.8s" },

  // ============== 蜂窝（六边形 outline 密集） ==============
  { el: <HexagonSVG size={38} color="#c4b5fd" />, style: { position: "fixed", top: "65%", left: "5%", zIndex: 0, opacity: 0.35 }, anim: "spin-slow 80s linear infinite" },
  { el: <HexagonSVG size={30} color="#a78bfa" />, style: { position: "fixed", top: "8%", right: "18%", zIndex: 0, opacity: 0.3 }, anim: "spin-slow 95s linear infinite reverse", delay: "2s" },
  { el: <HexagonSVG size={24} color="#ddd6fe" />, style: { position: "fixed", bottom: "50%", right: "6%", zIndex: 0, opacity: 0.25 }, anim: "spin-slow 100s linear infinite", delay: "0.5s" },

  // ============== 十字准星 ==============
  { el: <CrosshairSVG size={32} color="#a78bfa" />, style: { position: "fixed", top: "55%", right: "22%", zIndex: 0, opacity: 0.35 }, anim: "spin-slow 65s linear infinite" },
  { el: <CrosshairSVG size={26} color="#fcd34d" />, style: { position: "fixed", bottom: "5%", left: "15%", zIndex: 0, opacity: 0.3 }, anim: "spin-slow 78s linear infinite reverse", delay: "1.3s" },

  // ============== 彗星 ==============
  { el: <CometSVG size={56} />, style: { position: "fixed", top: "3%", left: "20%", zIndex: 0, opacity: 0.5, filter: goldGlow }, anim: "float-slow 18s ease-in-out infinite", delay: "0.7s" },

  // ============== 小星点（密集闪烁层） ==============
  // 金色小点
  { el: <DotSVG size={7} color="#fde047" />, style: { position: "fixed", top: "25%", left: "15%", zIndex: 0, opacity: 0.7 }, anim: "twinkle 2.2s ease-in-out infinite" },
  { el: <DotSVG size={5} color="#fde047" />, style: { position: "fixed", top: "45%", left: "8%", zIndex: 0, opacity: 0.55 }, anim: "twinkle 3.5s ease-in-out infinite", delay: "1.6s" },
  { el: <DotSVG size={6} color="#fde047" />, style: { position: "fixed", top: "58%", left: "14%", zIndex: 0, opacity: 0.5 }, anim: "twinkle 2.8s ease-in-out infinite", delay: "2.4s" },
  { el: <DotSVG size={5} color="#fde047" />, style: { position: "fixed", bottom: "20%", left: "30%", zIndex: 0, opacity: 0.5 }, anim: "twinkle 3.2s ease-in-out infinite", delay: "1.2s" },
  { el: <DotSVG size={7} color="#fde047" />, style: { position: "fixed", top: "35%", right: "20%", zIndex: 0, opacity: 0.65 }, anim: "twinkle 2.6s ease-in-out infinite", delay: "0.4s" },
  { el: <DotSVG size={4} color="#fde047" />, style: { position: "fixed", bottom: "45%", right: "15%", zIndex: 0, opacity: 0.45 }, anim: "twinkle 3.8s ease-in-out infinite", delay: "2.8s" },
  { el: <DotSVG size={5} color="#fde047" />, style: { position: "fixed", bottom: "2%", left: "50%", zIndex: 0, opacity: 0.5 }, anim: "twinkle 3s ease-in-out infinite", delay: "0.9s" },
  // 紫色小点
  { el: <DotSVG size={6} color="#c4b5fd" />, style: { position: "fixed", top: "18%", left: "25%", zIndex: 0, opacity: 0.45 }, anim: "twinkle 4.2s ease-in-out infinite" },
  { el: <DotSVG size={4} color="#c4b5fd" />, style: { position: "fixed", top: "80%", left: "20%", zIndex: 0, opacity: 0.4 }, anim: "twinkle 3.6s ease-in-out infinite", delay: "1.8s" },
  { el: <DotSVG size={5} color="#c4b5fd" />, style: { position: "fixed", top: "12%", right: "25%", zIndex: 0, opacity: 0.4 }, anim: "twinkle 4s ease-in-out infinite", delay: "0.6s" },
  { el: <DotSVG size={4} color="#c4b5fd" />, style: { position: "fixed", bottom: "35%", right: "25%", zIndex: 0, opacity: 0.35 }, anim: "twinkle 3.4s ease-in-out infinite", delay: "2.2s" },

  // ============== 迷你五芒星（更密集） ==============
  { el: <TinyStarSVG size={10} color="#fde047" />, style: { position: "fixed", top: "5%", left: "35%", zIndex: 0, opacity: 0.55 }, anim: "breathe 3.5s ease-in-out infinite" },
  { el: <TinyStarSVG size={9} color="#fcd34d" />, style: { position: "fixed", top: "42%", left: "18%", zIndex: 0, opacity: 0.5 }, anim: "twinkle 2.8s ease-in-out infinite", delay: "1.5s" },
  { el: <TinyStarSVG size={11} color="#fde047" />, style: { position: "fixed", bottom: "15%", left: "38%", zIndex: 0, opacity: 0.55 }, anim: "breathe 4.5s ease-in-out infinite", delay: "0.7s" },
  { el: <TinyStarSVG size={8} color="#fcd34d" />, style: { position: "fixed", top: "70%", right: "8%", zIndex: 0, opacity: 0.45 }, anim: "twinkle 3.2s ease-in-out infinite", delay: "2.6s" },
  { el: <TinyStarSVG size={10} color="#fde047" />, style: { position: "fixed", top: "30%", right: "30%", zIndex: 0, opacity: 0.5 }, anim: "breathe 3.8s ease-in-out infinite", delay: "1.1s" },
];

/** 背景装饰贴纸 —— 独立组件，挂载在 body 根层 */
export function DecorativeStickers() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
      {stickers.map((s, i) => (
        <span
          key={i}
          style={{
            ...s.style,
            animation: s.anim,
            animationDelay: s.delay ?? "0s",
            willChange: "transform, opacity",
          }}
        >
          {s.el}
        </span>
      ))}
    </div>
  );
}

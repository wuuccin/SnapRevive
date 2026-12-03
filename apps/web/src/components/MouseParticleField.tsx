// 鼠标追踪粒子场（增强版）—— Canvas 2D + requestAnimationFrame
// 三层叠加：
//   A. 魔法光球跟随（lerp 缓动，带延迟丝滑感 + 旋转符文环 + 呼吸星核）
//   B. 鼠标拖尾粒子（移动时 spawn 发光粒子，带寿命消散，彗星尾迹感）
//   C. 背景粒子强吸引（鼠标半径内强力聚拢 + 切向漩涡）
// pointer-events:none + z-index:-1 不挡任何交互
import { useEffect, useRef } from "react";

type Particle = {
  x: number; y: number; vx: number; vy: number;
  baseX: number; baseY: number; r: number;
  hue: "violet" | "amber";
};

type Trail = {
  x: number; y: number; vx: number; vy: number;
  r: number; life: number; maxLife: number; hue: "violet" | "amber";
};

// ===== 可调参数（想微调改这里） =====
const PARTICLE_COUNT = 90;      // 背景粒子数
const MOUSE_RADIUS = 175;       // 鼠标吸引半径
const MOUSE_STRENGTH = 0.22;    // 吸引强度（越大越粘，之前 0.06 太弱）
const RETURN_STRENGTH = 0.02;   // 背景粒子回位弹性
const LINE_DIST = 110;          // 近邻连线距离
const ORB_EASE = 0.16;          // 光球跟随缓动（0-1，越小越延迟/丝滑）
const ORB_RADIUS = 38;          // 光球半径
const TRAIL_MAX = 180;          // 拖尾粒子上限（防卡顿）
const TRAIL_LIFE = 48;          // 拖尾寿命（帧数）
const SPAWN_PER_FRAME = 3;      // 每帧 spawn 拖尾数

export function MouseParticleField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef<{ x: number; y: number; active: boolean }>({
    x: -9999, y: -9999, active: false,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0, height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let particles: Particle[] = [];
    let trails: Trail[] = [];
    let animId = 0;
    let time = 0;

    // 光球 current 位置（独立于鼠标 target，做 lerp 缓动）
    let orbX = -9999, orbY = -9999;
    let orbAlpha = 0; // 光球透明度（进入渐显 / 离开渐隐）
    let lastMx = -9999, lastMy = -9999; // 上帧鼠标位置，用于算速度 spawn 拖尾

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas!.width = width * dpr;
      canvas!.height = height * dpr;
      canvas!.style.width = width + "px";
      canvas!.style.height = height + "px";
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      initParticles();
    }

    function initParticles() {
      particles = [];
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const x = Math.random() * width;
        const y = Math.random() * height;
        particles.push({
          x, y, baseX: x, baseY: y,
          vx: (Math.random() - 0.5) * 0.25,
          vy: (Math.random() - 0.5) * 0.25,
          r: Math.random() * 1.6 + 0.6,
          hue: Math.random() > 0.72 ? "amber" : "violet",
        });
      }
    }

    function spawnTrail(mx: number, my: number, speed: number) {
      // 鼠标越快 spawn 越多（速度越大尾迹越密）
      const count = Math.min(SPAWN_PER_FRAME + Math.floor(speed / 6), 6);
      for (let i = 0; i < count; i++) {
        if (trails.length >= TRAIL_MAX) break;
        const angle = Math.random() * Math.PI * 2;
        const spd = Math.random() * 1.2 + 0.2;
        const life = TRAIL_LIFE + Math.random() * 24;
        trails.push({
          x: mx + (Math.random() - 0.5) * 8,
          y: my + (Math.random() - 0.5) * 8,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          r: Math.random() * 2.2 + 1,
          life, maxLife: life,
          hue: Math.random() > 0.55 ? "amber" : "violet",
        });
      }
    }

    function onMove(e: MouseEvent) {
      mouseRef.current.x = e.clientX;
      mouseRef.current.y = e.clientY;
      mouseRef.current.active = true;
    }
    function onLeave() { mouseRef.current.active = false; }
    function onTouch(e: TouchEvent) {
      if (e.touches.length > 0) {
        mouseRef.current.x = e.touches[0].clientX;
        mouseRef.current.y = e.touches[0].clientY;
        mouseRef.current.active = true;
      }
    }

    function step() {
      ctx!.clearRect(0, 0, width, height);
      time += 1;

      const { x: mx, y: my, active } = mouseRef.current;

      // ===== 光球缓动跟随（target/current 分离 + lerp） =====
      if (active) {
        // 首次激活时直接对齐，避免从屏幕外飞进来
        if (orbX < -9000) { orbX = mx; orbY = my; lastMx = mx; lastMy = my; }
        orbX += (mx - orbX) * ORB_EASE;
        orbY += (my - orbY) * ORB_EASE;
        orbAlpha = Math.min(1, orbAlpha + 0.08);
      } else {
        orbAlpha = Math.max(0, orbAlpha - 0.05);
      }

      // ===== B. 拖尾粒子 spawn（按鼠标速度） =====
      if (active) {
        const dx = mx - lastMx, dy = my - lastMy;
        const speed = Math.sqrt(dx * dx + dy * dy);
        if (speed > 1.5) spawnTrail(mx, my, speed);
        lastMx = mx; lastMy = my;
      }

      // ===== 拖尾更新 + 绘制 =====
      for (let i = trails.length - 1; i >= 0; i--) {
        const t = trails[i];
        t.x += t.vx; t.y += t.vy;
        t.vx *= 0.96; t.vy *= 0.96;
        t.life -= 1;
        if (t.life <= 0) { trails.splice(i, 1); continue; }
        const a = t.life / t.maxLife;
        const isAmber = t.hue === "amber";
        // 拖尾光晕
        const g = ctx!.createRadialGradient(t.x, t.y, 0, t.x, t.y, t.r * 6);
        if (isAmber) {
          g.addColorStop(0, `rgba(253, 224, 71, ${0.6 * a})`);
          g.addColorStop(1, "rgba(253, 224, 71, 0)");
        } else {
          g.addColorStop(0, `rgba(196, 181, 253, ${0.55 * a})`);
          g.addColorStop(1, "rgba(167, 139, 246, 0)");
        }
        ctx!.fillStyle = g;
        ctx!.beginPath();
        ctx!.arc(t.x, t.y, t.r * 6, 0, Math.PI * 2);
        ctx!.fill();
        // 实心核心
        ctx!.fillStyle = isAmber ? `rgba(253, 224, 71, ${a})` : `rgba(221, 214, 254, ${a})`;
        ctx!.beginPath();
        ctx!.arc(t.x, t.y, t.r, 0, Math.PI * 2);
        ctx!.fill();
      }

      // ===== C. 背景粒子强吸引（含切向漩涡） =====
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx; p.y += p.vy;
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;
        if (p.y < -10) p.y = height + 10;
        if (p.y > height + 10) p.y = -10;

        if (active && orbAlpha > 0.1) {
          const dx = orbX - p.x, dy = orbY - p.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < MOUSE_RADIUS * MOUSE_RADIUS) {
            const dist = Math.sqrt(distSq) || 1;
            const falloff = 1 - dist / MOUSE_RADIUS;
            // 径向吸引
            p.vx += (dx / dist) * falloff * MOUSE_STRENGTH;
            p.vy += (dy / dist) * falloff * MOUSE_STRENGTH;
            // 切向力（垂直于径向）→ 形成漩涡
            p.vx += (-dy / dist) * falloff * MOUSE_STRENGTH * 0.5;
            p.vy += (dx / dist) * falloff * MOUSE_STRENGTH * 0.5;
          }
        }
        // 回弹性
        p.vx += (p.baseX - p.x) * RETURN_STRENGTH * 0.003;
        p.vy += (p.baseY - p.y) * RETURN_STRENGTH * 0.003;
        p.vx *= 0.95; p.vy *= 0.95;
      }

      // 背景粒子连线
      ctx!.lineWidth = 0.6;
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const dx = a.x - b.x, dy = a.y - b.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < LINE_DIST * LINE_DIST) {
            const dist = Math.sqrt(distSq);
            const alpha = (1 - dist / LINE_DIST) * 0.18;
            ctx!.strokeStyle = a.hue === "amber"
              ? `rgba(253, 224, 71, ${alpha})`
              : `rgba(167, 139, 246, ${alpha})`;
            ctx!.beginPath();
            ctx!.moveTo(a.x, a.y);
            ctx!.lineTo(b.x, b.y);
            ctx!.stroke();
          }
        }
      }

      // 画背景粒子（带 glow）
      for (const p of particles) {
        const isAmber = p.hue === "amber";
        const grad = ctx!.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5);
        if (isAmber) {
          grad.addColorStop(0, "rgba(253, 224, 71, 0.55)");
          grad.addColorStop(1, "rgba(253, 224, 71, 0)");
        } else {
          grad.addColorStop(0, "rgba(196, 181, 253, 0.5)");
          grad.addColorStop(1, "rgba(167, 139, 246, 0)");
        }
        ctx!.fillStyle = grad;
        ctx!.beginPath();
        ctx!.arc(p.x, p.y, p.r * 5, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.fillStyle = isAmber ? "#fde047" : "#c4b5fd";
        ctx!.beginPath();
        ctx!.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx!.fill();
      }

      // ===== A. 魔法光球（在所有粒子之上） =====
      if (orbAlpha > 0.01) {
        const breath = 1 + Math.sin(time * 0.06) * 0.08; // 呼吸脉动
        const R = ORB_RADIUS * breath;
        const a = orbAlpha;

        // 外层大光晕
        const glow = ctx!.createRadialGradient(orbX, orbY, 0, orbX, orbY, R * 3.2);
        glow.addColorStop(0, `rgba(167, 139, 246, ${0.35 * a})`);
        glow.addColorStop(0.4, `rgba(139, 92, 246, ${0.15 * a})`);
        glow.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx!.fillStyle = glow;
        ctx!.beginPath();
        ctx!.arc(orbX, orbY, R * 3.2, 0, Math.PI * 2);
        ctx!.fill();

        // 旋转符文环（6 个等距星芒点）
        const ringR = R * 1.35;
        for (let k = 0; k < 6; k++) {
          const ang = (k / 6) * Math.PI * 2 + time * 0.025;
          const rx = orbX + Math.cos(ang) * ringR;
          const ry = orbY + Math.sin(ang) * ringR;
          const rg = ctx!.createRadialGradient(rx, ry, 0, rx, ry, 10);
          rg.addColorStop(0, `rgba(253, 224, 71, ${0.7 * a})`);
          rg.addColorStop(1, "rgba(253, 224, 71, 0)");
          ctx!.fillStyle = rg;
          ctx!.beginPath();
          ctx!.arc(rx, ry, 10, 0, Math.PI * 2);
          ctx!.fill();
          ctx!.fillStyle = `rgba(253, 224, 71, ${a})`;
          ctx!.beginPath();
          ctx!.arc(rx, ry, 2, 0, Math.PI * 2);
          ctx!.fill();
        }
        // 符文环描边（虚线）
        ctx!.strokeStyle = `rgba(196, 181, 253, ${0.35 * a})`;
        ctx!.lineWidth = 1;
        ctx!.setLineDash([3, 5]);
        ctx!.beginPath();
        ctx!.arc(orbX, orbY, ringR, 0, Math.PI * 2);
        ctx!.stroke();
        ctx!.setLineDash([]);

        // 内层光球
        const core = ctx!.createRadialGradient(orbX, orbY, 0, orbX, orbY, R);
        core.addColorStop(0, `rgba(253, 224, 71, ${0.85 * a})`);
        core.addColorStop(0.35, `rgba(253, 224, 71, ${0.35 * a})`);
        core.addColorStop(0.7, `rgba(196, 181, 253, ${0.25 * a})`);
        core.addColorStop(1, "rgba(139, 92, 246, 0)");
        ctx!.fillStyle = core;
        ctx!.beginPath();
        ctx!.arc(orbX, orbY, R, 0, Math.PI * 2);
        ctx!.fill();

        // 中心星核（跳动）
        const pulse = 0.6 + Math.sin(time * 0.12) * 0.4;
        ctx!.fillStyle = `rgba(255, 255, 255, ${pulse * a})`;
        ctx!.beginPath();
        ctx!.arc(orbX, orbY, 3.2, 0, Math.PI * 2);
        ctx!.fill();
      }

      animId = requestAnimationFrame(step);
    }

    resize();
    animId = requestAnimationFrame(step);
    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseleave", onLeave);
    window.addEventListener("touchmove", onTouch, { passive: true });

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("touchmove", onTouch);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[-1]"
      style={{ mixBlendMode: "screen" }}
    />
  );
}

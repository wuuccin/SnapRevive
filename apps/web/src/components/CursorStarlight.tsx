import { useEffect } from "react";

/** 鼠标星光提灯：三层时间阻尼追光 + 星尘尾迹。触屏与减少动态效果时自动关闭。 */
export function CursorStarlight() {
  useEffect(() => {
    if (window.matchMedia("(hover: none), (pointer: coarse)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const layers = [
      { id: "cursorGlow", speed: 2.6 },
      { id: "cursorMid", speed: 5.5 },
      { id: "cursorDot", speed: 11 },
    ].map((layer) => {
      const el = document.createElement("div");
      el.id = layer.id;
      el.setAttribute("aria-hidden", "true");
      document.body.appendChild(el);
      return { ...layer, el, x: window.innerWidth / 2, y: window.innerHeight / 2 };
    });

    let tx = window.innerWidth / 2;
    let ty = window.innerHeight / 2;
    let active = false;
    let lastFrame = performance.now();
    let idleTime = 0;
    let vx = 0;
    let vy = 0;
    let sparkAcc = 0;
    let lastSparkT = 0;
    let raf = 0;
    const colors = ["#fde047", "#fcd34d", "#c4b5fd", "#a78bfa", "#fff7cc"];

    function spawnSpark(x: number, y: number, strength: number) {
      if (document.querySelectorAll(".spark").length > 26) return;
      const s = document.createElement("span");
      s.className = "spark";
      const size = 2 + Math.random() * 3;
      s.style.width = s.style.height = `${size.toFixed(1)}px`;
      const color = colors[(Math.random() * colors.length) | 0];
      s.style.background = `radial-gradient(circle, rgba(255,255,255,.9), ${color} 60%, transparent 78%)`;
      s.style.boxShadow = `0 0 ${5 + size * 2}px 0 ${color}`;
      s.style.setProperty("--x", `${x + (Math.random() * 22 - 11)}px`);
      s.style.setProperty("--y", `${y + (Math.random() * 22 - 11)}px`);
      s.style.setProperty("--dx", `${(Math.random() * 54 - 27).toFixed(0)}px`);
      s.style.setProperty("--dy", `${(-18 - Math.random() * 34 * (0.5 + strength)).toFixed(0)}px`);
      s.style.setProperty("--dur", `${(0.9 + Math.random() * 0.8).toFixed(2)}s`);
      document.body.appendChild(s);
      s.addEventListener("animationend", () => s.remove());
    }

    function onMove(e: MouseEvent) {
      const dist = Math.hypot(e.clientX - tx, e.clientY - ty);
      tx = e.clientX;
      ty = e.clientY;
      if (!active) {
        active = true;
        layers.forEach((l) => { l.el.style.opacity = "1"; });
      }
      sparkAcc += dist;
      const now = performance.now();
      if (sparkAcc > 42 && now - lastSparkT > 90) {
        sparkAcc = 0;
        lastSparkT = now;
        spawnSpark(tx, ty, Math.min(dist / 30, 1));
      }
    }

    function onLeave() {
      active = false;
      layers.forEach((l) => { l.el.style.opacity = "0"; });
    }

    function frame(now: number) {
      const dt = Math.min((now - lastFrame) / 1000, 0.05);
      lastFrame = now;
      idleTime += dt;
      let pvx = 0;
      let pvy = 0;

      layers.forEach((l, i) => {
        const k = 1 - Math.exp(-l.speed * dt);
        const ox = l.x;
        const oy = l.y;
        l.x += (tx - l.x) * k;
        l.y += (ty - l.y) * k;
        if (i === 0) {
          pvx = (l.x - ox) / Math.max(dt, 0.001);
          pvy = (l.y - oy) / Math.max(dt, 0.001);
        }
        const drift = i === 0 ? Math.sin(idleTime * 0.9) * 3 : 0;
        l.el.style.transform = `translate3d(${(l.x + drift).toFixed(2)}px,${l.y.toFixed(2)}px,0)`;
      });

      vx += (pvx - vx) * (1 - Math.exp(-6 * dt));
      vy += (pvy - vy) * (1 - Math.exp(-6 * dt));
      const stretch = Math.min(Math.hypot(vx, vy) / 2600, 0.16);
      const angle = (Math.atan2(vy, vx) * 180) / Math.PI;
      layers[0].el.style.transform += ` rotate(${angle.toFixed(1)}deg) scale(${(1 + stretch).toFixed(3)},${(1 - stretch * 0.6).toFixed(3)})`;

      raf = requestAnimationFrame(frame);
    }

    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
      layers.forEach((l) => l.el.remove());
      document.querySelectorAll(".spark").forEach((s) => s.remove());
    };
  }, []);

  return null;
}

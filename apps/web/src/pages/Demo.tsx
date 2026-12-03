import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { DecorativeStickers } from "../components/DecorativeStickers";
import { getSessionId } from "../session";
import { MouseParticleField } from "../components/MouseParticleField";

export default function Demo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const shareUrl = `${window.location.origin}/?session=${encodeURIComponent(getSessionId())}`;

  useEffect(() => {
    if (canvasRef.current) {
      QRCode.toCanvas(canvasRef.current, shareUrl, { width: 180 }).catch(() => undefined);
    }
  }, [shareUrl]);

  async function run(action: "seed" | "reset") {
    setBusy(true);
    try {
      if (action === "reset") {
        await api.reset();
        setMessage("已清空魔法空间");
      } else {
        const result = await api.seed();
        setMessage(`已灌入 ${result.seeded} 张，跳过 ${result.skipped} 张`);
      }
    } catch (error) {
      setMessage(String(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
    <MouseParticleField />
    <DecorativeStickers />
    <div className="relative z-10 mx-auto max-w-2xl space-y-4 p-5">
      <Link to="/" className="inline-flex items-center gap-1 text-base text-amber-300 transition hover:text-amber-200">
        ← 返回魔法工作台
      </Link>
      <h1 className="label-display text-3xl gold-text">演示控制台</h1>

      <div className="panel space-y-3.5 p-5">
        <div className="text-base text-violet-300">手机扫码进入同一魔法空间</div>
        <div className="rounded-lg border border-violet-500/25 bg-night-2/60 p-4">
          <canvas ref={canvasRef} className="mx-auto" />
        </div>
        <div className="break-all text-sm text-violet-300/80">{shareUrl}</div>
      </div>

      <div className="flex flex-wrap gap-2.5">
        <button disabled={busy} onClick={() => run("seed")} className="btn-primary">
          ✨ 灌入预置水晶
        </button>
        <button disabled={busy} onClick={() => run("reset")} className="btn-ghost">
          清空魔法空间
        </button>
      </div>

      {message ? (
        <div className="panel px-4 py-3.5 text-base text-amber-300">🔮 {message}</div>
      ) : null}
    </div>
    </>
  );
}

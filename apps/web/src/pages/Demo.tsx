import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";
import { api } from "../api";
import { getSessionId } from "../session";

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
        setMessage("已清空当前空间");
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
    <div className="mx-auto max-w-2xl space-y-4 p-6">
      <h1 className="text-lg font-semibold">演示控制台</h1>

      <div className="space-y-2 rounded-xl border border-zinc-200 bg-white p-4">
        <div className="text-sm text-zinc-600">手机扫码进入同一空间</div>
        <canvas ref={canvasRef} />
        <div className="break-all text-xs text-zinc-400">{shareUrl}</div>
      </div>

      <div className="flex gap-2">
        <button
          disabled={busy}
          onClick={() => run("seed")}
          className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          灌入预置数据
        </button>
        <button
          disabled={busy}
          onClick={() => run("reset")}
          className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm disabled:opacity-50"
        >
          清空当前空间
        </button>
      </div>

      {message ? <div className="text-sm text-zinc-600">{message}</div> : null}
    </div>
  );
}

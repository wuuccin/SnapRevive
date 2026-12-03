export function EmptyState({ onPick }: { onPick: (query: string) => void }) {
  return (
    <div className="relative flex flex-col items-center justify-center rounded-2xl border border-dashed border-violet-500/30 bg-night-2/40 px-6 py-14 text-center">
      <svg
        className="absolute -top-2 left-10 h-3 w-3 animate-twinkle text-amber-300"
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z" />
      </svg>
      <svg
        className="absolute bottom-4 right-14 h-2.5 w-2.5 animate-twinkle text-violet-400"
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z" />
      </svg>

      <div className="relative mb-5 h-24 w-24">
        <div className="absolute left-2 top-4 h-16 w-20 -rotate-6 rounded-md border border-violet-500/25 bg-night-2 shadow-crystal" />
        <div className="absolute right-2 top-2 h-16 w-20 rotate-6 rounded-md border border-violet-500/30 bg-night-2 shadow-lift">
          <div className="m-1.5 h-9 rounded bg-gradient-to-br from-violet-800/50 to-violet-600/40" />
          <div className="mx-1.5 mt-1 h-1 w-10 rounded bg-violet-500/30" />
          <div className="mx-1.5 mt-1 h-1 w-7 rounded bg-violet-500/30" />
        </div>
      </div>
      <h3 className="label-cn-display text-xl text-ink">魔法相册还空着</h3>
      <p className="mt-2 max-w-sm text-sm text-violet-300">
        投入截图，它们会被唤醒成可搜索的记忆。或先试试这些咒语：
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {["上个月那张说周三交材料的截图", "那个很贵的酒店订单", "顺丰的快递单号"].map((q) => (
          <button
            key={q}
            onClick={() => onPick(q)}
            className="chip text-sm hover:border-violet-400 hover:bg-violet-500/20"
          >
            ✨ {q}
          </button>
        ))}
      </div>
    </div>
  );
}

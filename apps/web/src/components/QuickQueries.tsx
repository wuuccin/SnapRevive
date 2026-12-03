const QUERIES = [
  "上个月那张说周三交材料的截图",
  "那个很贵的酒店订单",
  "顺丰的快递单号是多少",
  "上个月杭州的活动海报",
  "报销发票一共多少钱",
];

export function QuickQueries({ onPick }: { onPick: (query: string) => void }) {
  return (
    <div>
      <h3 className="label-display mb-2.5 text-sm uppercase tracking-wider text-violet-300/90">试试这样问</h3>
      <div className="flex flex-col gap-1">
        {QUERIES.map((q) => (
          <button
            key={q}
            onClick={() => onPick(q)}
            className="group flex items-start gap-2 rounded-lg border border-transparent px-2.5 py-1.5 text-left text-sm text-violet-300 transition hover:border-violet-500/40 hover:bg-violet-500/10 hover:text-ink"
          >
            <span className="mt-0.5 text-amber-300 transition group-hover:translate-x-0.5">✦</span>
            <span className="line-clamp-1">{q}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

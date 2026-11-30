import { DOC_TYPES } from "@snaprevive/shared";

export function FilterChips(props: { value: string; onChange: (value: string) => void }) {
  const options = ["全部", ...DOC_TYPES];
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option}
          onClick={() => props.onChange(option)}
          className={
            option === props.value
              ? "rounded-full border border-emerald-400 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700"
              : "rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs text-zinc-500"
          }
        >
          {option}
        </button>
      ))}
    </div>
  );
}

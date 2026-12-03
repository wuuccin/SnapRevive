import { DOC_TYPES } from "@snaprevive/shared";

export function FilterChips(props: { value: string; onChange: (value: string) => void }) {
  const options = ["全部", ...DOC_TYPES];
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => {
        const active = option === props.value;
        return (
          <button
            key={option}
            onClick={() => props.onChange(option)}
            className={
              active
                ? "chip text-sm border-violet-500 bg-gradient-to-r from-violet-600 to-violet-500 text-white shadow-lift"
                : "chip text-sm text-violet-300 hover:border-violet-400 hover:text-violet-100"
            }
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}

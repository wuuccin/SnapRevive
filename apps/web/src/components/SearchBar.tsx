export function SearchBar(props: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  busy: boolean;
}) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        props.onSubmit();
      }}
      className="spell-ring group flex items-center gap-2.5 rounded-xl border border-violet-500/25 bg-night/45 px-3 py-1.5 transition"
    >
      <svg
        className="ml-0.5 h-5 w-5 shrink-0 text-violet-300 transition group-focus-within:text-amber-300"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <circle cx="11" cy="11" r="6" />
        <path d="m20 20-3.5-3.5" />
        <circle cx="11" cy="11" r="2.5" fill="currentColor" opacity="0.4" />
      </svg>
      <input
        id="search-input"
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
        placeholder="念出你记得的画面，比如：上个月那张说周三交材料的截图"
        className="min-w-0 flex-1 bg-transparent px-1 py-2 text-base text-ink outline-none placeholder:text-violet-400/60 sm:text-lg"
      />
      <button
        type="submit"
        disabled={props.busy}
        className="btn-primary flex shrink-0 items-center gap-1.5 !px-4 !py-2 text-sm sm:!px-5 sm:text-base"
      >
        {props.busy ? (
          <>
            <span className="magic-spinner" />
            施法中
          </>
        ) : (
          <>
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
            </svg>
            施法
          </>
        )}
      </button>
    </form>
  );
}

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
      className="flex gap-2"
    >
      <input
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
        placeholder="上个月那张说周三交材料的截图"
        className="flex-1 rounded-xl border-2 border-emerald-400 bg-white px-4 py-3 text-base outline-none focus:border-emerald-500"
      />
      <button
        type="submit"
        disabled={props.busy}
        className="rounded-xl bg-emerald-500 px-5 py-3 font-medium text-white disabled:opacity-50"
      >
        {props.busy ? "搜索中" : "搜索"}
      </button>
    </form>
  );
}

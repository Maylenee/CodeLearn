export default function MoreExamples({ items, onOpen }) {
  return (
    <section className="mt-10">
      <h2 className="text-[19px] font-bold text-slate-900 mb-2">More Examples</h2>
      <ul className="divide-y divide-slate-200 border-t border-b border-slate-200">
        {items.map((item, i) => (
          <li key={item.id || item.title} className={i % 2 === 0 ? "bg-slate-100" : "bg-white"}>
            <button
              type="button"
              onClick={() => onOpen?.(item)}
              className="group flex w-full items-center justify-between gap-3 px-2 py-[7px] text-left text-[15px] text-slate-800 hover:text-green-700"
            >
              <span>{item.title}</span>
              <span className="shrink-0 text-[13px] font-semibold text-green-700 opacity-60 group-hover:opacity-100">
                Try it »
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

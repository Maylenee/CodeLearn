export default function ExampleSection({ title, items, onOpen }) {
  return (
    <section className="mb-8">
      <h2 className="text-[19px] font-bold text-slate-900 mt-6 mb-2">{title}</h2>
      <ul className="divide-y divide-slate-200 border-t border-b border-slate-200">
        {items.map((item) => (
          <li key={item.id} className={items.indexOf(item) % 2 === 0 ? "bg-slate-100" : "bg-white"}>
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

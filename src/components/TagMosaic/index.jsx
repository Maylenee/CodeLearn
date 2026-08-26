import { Link } from "react-router-dom";

const PALETTE = ["#c8492b", "#f2cf4a", "#a7dedb", "#1a2233"];

export default function TagMosaic({ tags }) {
  return (
    <section className="grid grid-cols-2 md:grid-cols-4 gap-3 px-4 py-4">
      {tags.map((t, i) => {
        const color = PALETTE[Math.floor(i / 11) % PALETTE.length];
        const light = ["#f2cf4a", "#a7dedb"].includes(color);
        const inner = (
          <div
            className={`${
              light ? "text-[#1a2233]" : "text-white"
            } h-16 flex items-center justify-center text-sm font-semibold text-center px-2 cursor-pointer hover:opacity-90 rounded-lg`}
            style={{ backgroundColor: color }}
          >
            {t.name}
          </div>
        );
        return t.slug ? (
          <Link key={t.slug} to={`/learn/${t.slug}`}>
            {inner}
          </Link>
        ) : (
          <div key={`${t.name}-${i}`}>{inner}</div>
        );
      })}
    </section>
  );
}

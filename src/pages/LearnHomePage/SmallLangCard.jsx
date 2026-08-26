import { Link } from "react-router-dom";
import PillButton from "../../components/PillButton";

function isDarkHex(hex) {
  const c = String(hex || "").replace("#", "");
  if (c.length !== 6) return true;
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b < 140;
}

export default function SmallLangCard({ track }) {
  const color = track.color || "#f3c6cf";
  const dark = isDarkHex(color);
  const textColor = dark ? "text-white" : "text-[#1a2233]";
  return (
    <div
      className={`${textColor} p-8 flex flex-col justify-between h-full rounded-xl relative overflow-hidden`}
      style={{ backgroundColor: color }}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-white/25 via-transparent to-black/10 pointer-events-none" />
      <div className="relative">
        <h3 className="text-3xl font-black">{track.name}</h3>
        <p className="mt-2 text-sm opacity-90 max-w-[220px]">{track.tagline}</p>
      </div>
      <div className="relative mt-8 flex gap-3">
        <PillButton to={`/learn/${track.slug}`} className="!py-2 !px-4 !text-xs">
          Learn {track.name.split(".")[0]}
        </PillButton>
        {track.exercise_count > 0 && (
          <Link
            to={`/learn/${track.slug}/exercises`}
            className="!py-2 !px-4 !text-xs inline-flex items-center rounded-full border border-current opacity-90 hover:opacity-100"
          >
            Exercises ({track.exercise_count})
          </Link>
        )}
      </div>
    </div>
  );
}

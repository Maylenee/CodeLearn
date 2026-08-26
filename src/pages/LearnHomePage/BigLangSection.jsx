import { useNavigate } from "react-router-dom";
import PillButton from "../../components/PillButton";
import CodePanel from "../../components/CodePanel";

function isDarkHex(hex) {
  const c = String(hex || "").replace("#", "");
  if (c.length !== 6) return true;
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b < 140;
}

export default function BigLangSection({ track, example, nextColor }) {
  const color = track.color || "#1a2233";
  const dark = isDarkHex(color);
  const navigate = useNavigate();
  return (
    <section
      className={`${dark ? "text-white" : "text-[#1a2233]"} cursor-pointer`}
      style={{ backgroundColor: color }}
      onClick={() => navigate(`/learn/${track.slug}`)}
    >
      <div className="px-6 py-16 flex items-center justify-center">
        <div className="flex flex-col md:flex-row items-center gap-8 md:gap-12">
          <div className="text-center md:text-left">
            <h2 className="text-6xl font-black tracking-tight">{track.name}</h2>
            <p className="mt-3 text-lg opacity-90 max-w-xs mx-auto md:mx-0">{track.tagline}</p>
            {track.lesson_count > 0 && (
              <p className="mt-1 text-sm font-semibold underline underline-offset-2">
                {track.lesson_count} lessons
              </p>
            )}
            <div className="mt-6 flex justify-center md:justify-start gap-3">
              <PillButton to={`/learn/${track.slug}`}>
                Learn {track.name.split(" ")[0]}
              </PillButton>
              <PillButton variant="outline" onClick={(e) => e.stopPropagation()}>
                {track.name} Reference
              </PillButton>
            </div>
            <p className="mt-4 text-sm font-semibold underline underline-offset-2 cursor-pointer">
              {track.name} Certificate »
            </p>
          </div>
          <div className="flex justify-center shrink-0">
            <div className="w-80 sm:w-96">
              <CodePanel dark={dark} lines={example} />
            </div>
          </div>
        </div>
      </div>
      <svg
        className="block w-full h-12 md:h-16"
        viewBox="0 0 1440 80"
        preserveAspectRatio="none"
        fill={nextColor}
        aria-hidden="true"
      >
        <path d="M0,48 C180,80 360,0 540,24 C720,48 900,88 1080,56 C1260,24 1350,36 1440,52 L1440,80 L0,80 Z" />
      </svg>
    </section>
  );
}

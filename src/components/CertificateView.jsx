import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { TrackIcon } from "./icons.jsx";

// Sertifikat dirancang pada kanvas tetap A4 landscape (1123 x 794 px @96dpi),
// lalu diskalakan agar muat di lebar kontainer. Saat dicetak, skala dilepas
// (lihat .cert-print-root di index.css) sehingga hasil PDF tetap tajam dan satu halaman.
export const CERT_W = 1123;
export const CERT_H = 794;

const GREEN = "#0b5a3e";
const GOLD = "#b8974f";
const INK = "#1a1d1a";
const SERIF = '"Playfair Display", Georgia, "Times New Roman", serif';

const longDate = (v) =>
  v
    ? new Date(v).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })
    : "-";

export const certificateNumber = (c) =>
  `CL-${String(c?.id || "0000").replace(/[^a-z0-9]/gi, "").slice(-8).toUpperCase().padStart(8, "0")}`;

function Corner({ className, rotate }) {
  return (
    <svg
      className={`absolute ${className}`}
      style={{ transform: `rotate(${rotate}deg)` }}
      width="64"
      height="64"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
    >
      <path d="M2 62V16C2 8 8 2 16 2H62" stroke={GOLD} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M12 62V24C12 17 17 12 24 12H62" stroke={GREEN} strokeWidth="1" opacity=".5" />
      <circle cx="16" cy="16" r="3.5" fill={GOLD} />
    </svg>
  );
}

function Seal() {
  const gid = `seal-${useId().replace(/:/g, "")}`;
  const points = Array.from({ length: 32 }, (_, i) => {
    const a = (i / 32) * Math.PI * 2;
    const r = i % 2 ? 54 : 60;
    return `${(64 + r * Math.cos(a)).toFixed(2)},${(64 + r * Math.sin(a)).toFixed(2)}`;
  }).join(" ");
  return (
    <svg width="132" height="150" viewBox="0 0 128 150" aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e6cd8a" />
          <stop offset=".5" stopColor="#b8974f" />
          <stop offset="1" stopColor="#8f7233" />
        </linearGradient>
      </defs>
      <path d="M40 104 28 148l22-10 14 12 6-48z" fill={GREEN} />
      <path d="M88 104l12 44-22-10-14 12-6-48z" fill="#094631" />
      <polygon points={points} fill={`url(#${gid})`} />
      <circle cx="64" cy="64" r="44" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1.5" />
      <circle cx="64" cy="64" r="38" fill={GREEN} />
      <path
        d="M47 65l12 12 23-26"
        fill="none"
        stroke="#f4e7bd"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CertificateSheet({ certificate }) {
  const c = certificate;
  const text =
    c.certificateText ||
    `telah menyelesaikan seluruh materi dan lulus ujian sertifikasi ${c.trackName} di CodeLearn.`;
  return (
    <div
      className="relative overflow-hidden"
      style={{ width: CERT_W, height: CERT_H, background: "#fbf9f4", color: INK }}
    >
      {/* bingkai */}
      <div className="absolute inset-[18px]" style={{ border: `3px solid ${GREEN}` }} />
      <div className="absolute inset-[28px]" style={{ border: `1px solid ${GOLD}` }} />
      <Corner className="left-[40px] top-[40px]" rotate={0} />
      <Corner className="right-[40px] top-[40px]" rotate={90} />
      <Corner className="bottom-[40px] right-[40px]" rotate={180} />
      <Corner className="bottom-[40px] left-[40px]" rotate={270} />

      {/* watermark */}
      <img
        src="/logo.png"
        alt=""
        className="pointer-events-none absolute left-1/2 top-1/2 w-[520px] -translate-x-1/2 -translate-y-1/2 select-none"
        style={{ opacity: 0.045 }}
      />

      <div className="absolute inset-0 flex flex-col items-center px-[120px] pt-[70px] text-center">
        <img src="/logo.png" alt="CodeLearn" style={{ height: 38 }} />

        <p
          className="mt-9 font-semibold uppercase"
          style={{ fontSize: 15, letterSpacing: "0.42em", color: GREEN }}
        >
          Sertifikat Kelulusan
        </p>
        <p className="mt-1 italic" style={{ fontFamily: SERIF, fontSize: 21, color: "#7d766a" }}>
          Certificate of Completion
        </p>

        <p className="mt-12" style={{ fontSize: 16, color: "#5d574d" }}>
          Dengan bangga diberikan kepada
        </p>
        <h2
          className="mt-2 w-full truncate"
          style={{
            fontFamily: SERIF,
            fontWeight: 700,
            fontSize: 68,
            lineHeight: 1.15,
            letterSpacing: 0,
            color: INK,
          }}
        >
          {c.fullName || "CodeLearn Learner"}
        </h2>
        <div
          className="mt-2 h-px w-[520px]"
          style={{ background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)` }}
        />

        <p className="mt-7 max-w-[720px]" style={{ fontSize: 17, lineHeight: 1.65, color: "#433f38", textWrap: "balance" }}>
          {text}
        </p>

        <div
          className="mt-8 inline-flex items-center gap-3 rounded-full px-7 py-3"
          style={{ background: "#eef6f1", border: `1px solid #afd6c1` }}
        >
          <TrackIcon name={c.trackName} size={26} />
          <span style={{ fontFamily: SERIF, fontSize: 24, fontWeight: 700, color: GREEN }}>
            {c.trackName}
          </span>
        </div>

        {/* footer: tanda tangan - segel - detail */}
        <div className="absolute bottom-[78px] left-[110px] right-[110px] flex items-end justify-between">
          <div style={{ width: 260 }}>
            <p className="italic" style={{ fontFamily: SERIF, fontSize: 28, color: GREEN, lineHeight: 1 }}>
              CodeLearn
            </p>
            <div className="mt-1 h-px" style={{ background: INK, opacity: 0.55 }} />
            <p className="mt-1.5 font-semibold uppercase" style={{ fontSize: 11, letterSpacing: "0.2em", color: "#5d574d" }}>
              Penyelenggara
            </p>
          </div>

          <div className="-mb-3">
            <Seal />
          </div>

          <div style={{ width: 260 }} className="text-right">
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1" style={{ fontSize: 13 }}>
              <dt style={{ color: "#7d766a" }}>Nilai ujian</dt>
              <dd className="font-bold">{c.quizScore != null ? `${c.quizScore}%` : "-"}</dd>
              <dt style={{ color: "#7d766a" }}>Diterbitkan</dt>
              <dd className="font-bold">{longDate(c.issuedAt)}</dd>
              <dt style={{ color: "#7d766a" }}>No. sertifikat</dt>
              <dd className="font-mono font-bold" style={{ fontSize: 12 }}>
                {certificateNumber(c)}
              </dd>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}

// Menskalakan kanvas tetap agar pas dengan lebar kontainer (tanpa scroll horizontal).
export default function CertificateView({ certificate }) {
  const box = useRef(null);
  const [scale, setScale] = useState(0.6);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setScale(Math.min(1, el.clientWidth / CERT_W));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={box}
      className="cert-frame w-full overflow-hidden rounded-lg shadow-lg ring-1 ring-slate-300"
      style={{ height: CERT_H * scale }}
    >
      <div style={{ width: CERT_W, height: CERT_H, transform: `scale(${scale})`, transformOrigin: "top left" }}>
        <CertificateSheet certificate={certificate} />
      </div>
      {/* Salinan untuk cetak: di luar #root agar hanya ini yang tampil di jendela cetak. */}
      {createPortal(
        <div className="cert-print-root">
          <CertificateSheet certificate={certificate} />
        </div>,
        document.body
      )}
    </div>
  );
}

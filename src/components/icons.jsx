import React from "react";
import { SiHtml5, SiCss, SiJavascript, SiPython, SiOpenjdk, SiPhp, SiC, SiCplusplus, SiSharp, SiBootstrap, SiReact, SiMysql, SiJquery, SiXml, SiSass, SiGit, SiAngular, SiGo, SiTypescript, SiDjango, SiMongodb, SiPostgresql, SiRust, SiGnubash, SiNumpy, SiPandas, SiScipy, SiSwift, SiNodedotjs, SiR, SiDotnet, SiKotlin, SiVuedotjs } from "react-icons/si";
import { Database, FileSpreadsheet, Code, ShieldCheck, LineChart, BarChart3, Network, Image, Palette, Sparkles, Smartphone, Lightbulb, Layers, BookOpen, Cloud, Accessibility } from "lucide-react";

export function DashboardIcon({ className }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <rect x="3" y="3" width="7" height="9" rx="1" />
      <rect x="14" y="3" width="7" height="5" rx="1" />
      <rect x="14" y="12" width="7" height="9" rx="1" />
      <rect x="3" y="16" width="7" height="5" rx="1" />
    </svg>
  );
}

export function ProgressIcon({ className }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M3 17l5-5 4 4 8-8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14 8h6v6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function LeagueIcon({ className }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path
        d="M8 21h8M12 17v4M7 4h10v4a5 5 0 01-10 0V4z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M7 6H4a1 1 0 00-1 1c0 3 2 4 4 4M17 6h3a1 1 0 011 1c0 3-2 4-4 4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BookmarkIcon({ className }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M6 3h12v18l-6-4-6 4V3z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CertificateIcon({ className }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M9 20l3-2 3 2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ProfileIcon({ className }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20a8 8 0 0116 0" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const LANG_META = {
  HTML: { abbr: "5", color: "#E34F26" },
  CSS: { abbr: "CSS", color: "#1572B6" },
  JavaScript: { abbr: "JS", color: "#F7DF1E" },
  SQL: { abbr: "SQL", color: "#336791" },
  Python: { abbr: "Py", color: "#3776AB" },
  Java: { abbr: "JV", color: "#E76F00" },
  PHP: { abbr: "PH", color: "#777BB4" },
  C: { abbr: "C", color: "#5C6BC0" },
  "C++": { abbr: "C+", color: "#00599C" },
  "C#": { abbr: "C#", color: "#68217A" },
  "Bootstrap 4": { abbr: "B4", color: "#7952B3" },
  "Bootstrap 5": { abbr: "B5", color: "#7952B3" },
  "Bootstrap 3": { abbr: "B3", color: "#7952B3" },
  React: { abbr: "Rx", color: "#61DAFB" },
  MySQL: { abbr: "My", color: "#00758F" },
  jQuery: { abbr: "JQ", color: "#0769AD" },
  Django: { abbr: "Dj", color: "#092E20" },
  NumPy: { abbr: "Np", color: "#013243" },
  Pandas: { abbr: "Pd", color: "#150458" },
  "Node.js": { abbr: "No", color: "#339933" },
  R: { abbr: "R", color: "#276DC3" },
  TypeScript: { abbr: "TS", color: "#3178C6" },
  AngularJS: { abbr: "NG", color: "#DD0031" },
  Git: { abbr: "Gt", color: "#F05032" },
  PostgreSQL: { abbr: "Pg", color: "#336791" },
  MongoDB: { abbr: "Mo", color: "#47A248" },
  ASP: { abbr: "AS", color: "#512BD4" },
  Go: { abbr: "Go", color: "#00ADD8" },
  Kotlin: { abbr: "Kt", color: "#7F52FF" },
  "AWS ML": { abbr: "ML", color: "#FF9900" },
  SASS: { abbr: "Ss", color: "#CC6699" },
  "Vue.js": { abbr: "Vu", color: "#42B883" },
  DSA: { abbr: "DS", color: "#5C6BC0" },
  SciPy: { abbr: "Sp", color: "#8CAAE6" },
  "Cyber Security": { abbr: "Cy", color: "#0EA5E9" },
  "Data Science": { abbr: "Da", color: "#F50057" },
  "AWS Cloud": { abbr: "AW", color: "#FF9900" },
  "AWS Serverless": { abbr: "SL", color: "#FF9900" },
  Accessibility: { abbr: "Ac", color: "#6D28D9" },
  Excel: { abbr: "Xl", color: "#217346" },
  XML: { abbr: "XM", color: "#005A9C" },
  Bash: { abbr: "Ba", color: "#4EAA25" },
  Rust: { abbr: "Rs", color: "#CE422B" },
  Statistics: { abbr: "St", color: "#8E44AD" },
  "W3.CSS": { abbr: "W3", color: "#4CAF50" },
};

function isLightColor(hex) {
  const c = hex.replace("#", "");
  const r = parseInt(c.substr(0, 2), 16);
  const g = parseInt(c.substr(2, 2), 16);
  const b = parseInt(c.substr(4, 2), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6;
}

export function LangIcon({ name, className, color }) {
  const meta = LANG_META[name] || {
    abbr: null,
    color: color || "#64748b",
  };
  const parts = String(name || "?").trim().split(/\s+/);
  const abbr =
    meta.abbr ||
    (parts.length >= 2
      ? (parts[0][0] + parts[1][0]).toUpperCase()
      : (name || "?").slice(0, 2).toUpperCase());
  const bg = color || meta.color;
  const text = isLightColor(bg) ? "#1f2937" : "#ffffff";
  const fontSize = abbr.length >= 4 ? 7 : abbr.length === 3 ? 9 : 11;
  return (
    <svg viewBox="0 0 24 24" className={className}>
      <rect x="2" y="2" width="20" height="20" rx="5" fill={bg} />
      <text
        x="12"
        y="12"
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={fontSize}
        fontWeight="700"
        fill={text}
      >
        {abbr}
      </text>
    </svg>
  );
}

const LANG_LOGO = {
  HTML: SiHtml5,
  CSS: SiCss,
  JavaScript: SiJavascript,
  Python: SiPython,
  Java: SiOpenjdk,
  PHP: SiPhp,
  C: SiC,
  "C++": SiCplusplus,
  "C#": SiSharp,
  "Bootstrap 4": SiBootstrap,
  "Bootstrap 5": SiBootstrap,
  "Bootstrap 3": SiBootstrap,
  React: SiReact,
  MySQL: SiMysql,
  jQuery: SiJquery,
  Django: SiDjango,
  NumPy: SiNumpy,
  Pandas: SiPandas,
  "Node.js": SiNodedotjs,
  R: SiR,
  TypeScript: SiTypescript,
  AngularJS: SiAngular,
  Git: SiGit,
  PostgreSQL: SiPostgresql,
  MongoDB: SiMongodb,
  ASP: SiDotnet,
  Go: SiGo,
  Kotlin: SiKotlin,
  SASS: SiSass,
  "Vue.js": SiVuedotjs,
  SciPy: SiScipy,
  XML: SiXml,
  Bash: SiGnubash,
  Rust: SiRust,
  SQL: Database,
  Excel: FileSpreadsheet,
  "AWS ML": Cloud,
  "AWS Cloud": Cloud,
  "AWS Serverless": Cloud,
  DSA: Network,
  "Cyber Security": ShieldCheck,
  "Data Science": BarChart3,
  Statistics: LineChart,
  Accessibility: Accessibility,
  "W3.CSS": Code,
};

export function LangLogo({ name, size = 28, className = "shrink-0", color }) {
  const Logo = LANG_LOGO[name];
  const tint = color || LANG_META[name]?.color;
  if (Logo) return <Logo size={size} className={className} color={tint} />;
  return <LangIcon name={name} className={className} color={color} />;
}

const ICONS = {
  facebook:
    "M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z",
  github:
    "M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z",
  youtube:
    "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z",
  linkedin:
    "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.225 0z",
  instagram:
    "M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zm0 10.162a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z",
};

// Peta slug track -> ikon SVG (Semua single-color / currentColor supaya
// bisa di-tint dengan warna brand aslinya).
const MAP = {
  html: SiHtml5,
  css: SiCss,
  javascript: SiJavascript,
  python: SiPython,
  sql: Database,
  java: SiOpenjdk,
  php: SiPhp,
  "w3-css": Code,
  c: SiC,
  cpp: SiCplusplus,
  "c-sharp": SiSharp,
  "how-to": Lightbulb,
  bootstrap: SiBootstrap,
  react: SiReact,
  mysql: SiMysql,
  jquery: SiJquery,
  excel: FileSpreadsheet,
  xml: SiXml,
  sass: SiSass,
  icons: Layers,
  rwd: Smartphone,
  svg: Image,
  canvas: Image,
  colors: Palette,
  git: SiGit,
  "cyber-security": ShieldCheck,
  angular: SiAngular,
  appml: BookOpen,
  go: SiGo,
  typescript: SiTypescript,
  django: SiDjango,
  mongodb: SiMongodb,
  statistics: LineChart,
  "data-science": BarChart3,
  postgresql: SiPostgresql,
  rust: SiRust,
  dsa: Network,
  bash: SiGnubash,
  swift: SiSwift,
  ai: Sparkles,
  numpy: SiNumpy,
  pandas: SiPandas,
  scipy: SiScipy,
  matplotlib: LineChart,
  "machine-learning": Sparkles,
};

// Warna brand ASLI tiap track (bukan dari DB) supaya ikonnya berwarna
// seperti logo resminya. Fallback ke warna DB bila tak terdaftar.
const BRAND_COLOR = {
  html: "#E34F26",
  css: "#1572B6",
  javascript: "#F7DF1E",
  python: "#3776AB",
  sql: "#336791",
  java: "#E76F00",
  php: "#777BB4",
  "w3-css": "#4CAF50",
  c: "#5C6BC0",
  cpp: "#00599C",
  "c-sharp": "#68217A",
  "how-to": "#6D28D9",
  bootstrap: "#7952B3",
  react: "#61DAFB",
  mysql: "#00758F",
  jquery: "#0769AD",
  excel: "#217346",
  xml: "#005A9C",
  sass: "#CC6699",
  icons: "#7C3AED",
  rwd: "#0EA5E9",
  svg: "#FFB13B",
  canvas: "#FF7F50",
  colors: "#F59E0B",
  git: "#F05032",
  "cyber-security": "#0EA5E9",
  angular: "#DD0031",
  appml: "#0EA5E9",
  go: "#00ADD8",
  typescript: "#3178C6",
  django: "#0C4B33",
  mongodb: "#47A248",
  statistics: "#8E44AD",
  "data-science": "#F50057",
  postgresql: "#336791",
  rust: "#CE422B",
  dsa: "#5C6BC0",
  bash: "#4EAA25",
  swift: "#F05138",
  ai: "#6D28D9",
  numpy: "#013243",
  pandas: "#150458",
  scipy: "#8CAAE6",
  matplotlib: "#11557C",
  "machine-learning": "#6D28D9",
};

export function TrackIcon({ slug, name, color, mono, size = 28, className = "shrink-0" }) {
  const Icon =
    (slug && MAP[slug]) ||
    (name && MAP[String(name).trim().toLowerCase()]) ||
    Code;
  const key = (slug || (name ? String(name).trim().toLowerCase() : "")) || "";
  const tint = mono || BRAND_COLOR[key] || color || "#64748b";
  return <Icon size={size} className={className} color={tint} />;
}

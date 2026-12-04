import React from "react";

const MAP = {
  cat: "/avatar/cat.png",
  duck: "/avatar/duck.png",
  gorilla: "/avatar/gorilla.png",
  panda: "/avatar/panda.png",
  rabbit: "/avatar/rabbit.png",
};
const FALLBACK = "/avatar/cat.png";

// Avatar: bisa berupa foto kustom (url) ATAU salah satu PNG hewan (style).
export function Avatar({ style, url, size = 64, className = "" }) {
  const src = url || MAP[style] || FALLBACK;
  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      className={`rounded-full object-cover bg-slate-100 ring-1 ring-slate-200 ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

// Data avatar: pilihan gaya berbasis PNG hewan (public/avatar).
// Tidak ada kosmetik/aksesoris — avatar cukup karakter hewan yang dipilih.
export const AVATAR_BASES = [
  { id: "cat", label: "Cat" },
  { id: "duck", label: "Duck" },
  { id: "gorilla", label: "Gorilla" },
  { id: "panda", label: "Panda" },
  { id: "rabbit", label: "Rabbit" },
];

export function baseEmoji() {
  return "";
}

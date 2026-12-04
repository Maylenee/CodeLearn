// Helper fetch & util kecil yang sebelumnya diduplikasi di banyak halaman.

export async function postJson(path, body, method = "POST") {
  const res = await fetch(path, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Terjadi kesalahan.");
  return data;
}

export async function fetchTrack(slug) {
  const res = await fetch(`/api/learn?slug=${encodeURIComponent(slug)}`);
  if (!res.ok) throw new Error(`/api/learn?slug=${slug} ${res.status}`);
  return res.json();
}

export async function fetchDashboard(userId) {
  const res = await fetch(`/api/dashboard?userId=${encodeURIComponent(userId)}`);
  if (!res.ok) throw new Error(`/api/dashboard ${res.status}`);
  return res.json();
}

export async function fetchLeague(userId) {
  const q = userId ? `?userId=${encodeURIComponent(userId)}` : "";
  const res = await fetch(`/api/dashboard/league${q}`);
  if (!res.ok) throw new Error(`/api/dashboard/league ${res.status}`);
  return res.json();
}

export async function fetchBookmarks(userId) {
  const res = await fetch(`/api/dashboard/bookmarks?userId=${encodeURIComponent(userId)}`);
  if (!res.ok) throw new Error(`/api/dashboard/bookmarks ${res.status}`);
  return res.json();
}

export const LEAGUE_TIERS = [
  "Wood", "Bronze", "Silver", "Gold", "Platinum", "Diamond", "Master", "Grandmaster",
];

export function tierName(tier) {
  return LEAGUE_TIERS[Number(tier) || 0] || "Wood";
}

export function titleCase(slug) {
  return slug.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

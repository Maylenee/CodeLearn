// Membersihkan sisa-sisa halaman sumber yang ikut terbawa saat materi di-scrape
// ke content_md: tombol "Try Adventure Mode / Share" di awal, serta blok
// "Video ... Sign in to track progress", "Free account", ajakan aplikasi,
// "Report Error", daftar "Top Tutorials" dan hak cipta di akhir.
// Ini perbaikan di sisi tampilan; data di database tidak diubah.

const HEAD_NOISE = /^\s*(?:(?:[‹›«»])?\s*(?:Previous|Next|Try Adventure Mode|Adventure Mode|Share)\b\s*[‹›«»]?\s*)+/i;

// Penanda awal blok sampah di bagian bawah. Dipotong dari kemunculan paling awal.
const TAIL_MARKERS = [
  /(?:^|\s)Video:\s[^\n]{0,120}?(?:Sign in to track progress|REMOVE ADS)/i,
  /(?:^|\s)(?:★|☆)?\s*Sign in to track progress/i,
  /\bFree account\b/i,
  /\bTrack your progress\b/i,
  /\bLearn in Adventure Mode\b/i,
  /\bReport Error\b/i,
  /\bIf you want to report an error\b/i,
  /\bTop (?:Tutorials|References|Examples)\b/i,
  /\bGet Certified\b/i,
  /\bCopyright 1999/i,
];

export function cleanLessonMarkdown(md) {
  if (!md) return md;
  let text = md.replace(HEAD_NOISE, "");
  let cut = -1;
  for (const re of TAIL_MARKERS) {
    const m = re.exec(text);
    if (m && m.index > 0 && (cut === -1 || m.index < cut)) cut = m.index;
  }
  if (cut > 0) text = text.slice(0, cut);
  return text.trim();
}

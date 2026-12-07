import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import AccountLayout from "../components/AccountLayout.jsx";
import HtmlTestModal from "../components/HtmlTestModal.jsx";
import { TrackIcon } from "../components/icons.jsx";
import { Search, ArrowDown, X, Award, Printer } from "lucide-react";
import CertificateView, { certificateNumber } from "../components/CertificateView.jsx";

async function fetchCertificates(userId) {
  const res = await fetch(`/api/dashboard/certificates?userId=${encodeURIComponent(userId)}`);
  if (!res.ok) throw new Error(`/api/dashboard/certificates ${res.status}`);
  return res.json();
}

function CertificateModal({ certificate, onClose }) {
  useEffect(() => {
    if (!certificate) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [certificate, onClose]);

  if (!certificate) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 px-4 py-8 backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="relative w-full max-w-[1000px] rounded-2xl bg-paper p-4 shadow-2xl sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3 print:hidden">
          <div>
            <p className="text-[15px] font-bold text-slate-900">Sertifikat {certificate.trackName}</p>
            <p className="text-[12px] text-slate-500">No. {certificateNumber(certificate)}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-green-700 px-4 py-2 text-[13px] font-semibold text-white hover:bg-green-800"
            >
              <Printer className="h-4 w-4" /> Cetak<span className="hidden sm:inline">&nbsp;/ Simpan PDF</span>
            </button>
            <button
              onClick={onClose}
              className="rounded-md p-2 text-slate-500 hover:bg-slate-200 hover:text-slate-800"
              aria-label="Tutup"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <CertificateView certificate={certificate} />

        <p className="mt-3 text-center text-[12px] text-slate-500 print:hidden">
          Di jendela cetak, pilih <strong>Simpan sebagai PDF</strong> untuk mengunduhnya.
        </p>
      </div>
    </div>
  );
}

export default function CertificatesPage() {
  const [userId] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("codelearn_user") || "null")?.id || null;
    } catch {
      return null;
    }
  });
  const [certificates, setCertificates] = useState([]);
  const [exams, setExams] = useState([]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");
  const [exam, setExam] = useState({ open: false, trackId: null, trackName: "" });
  const [viewingCert, setViewingCert] = useState(null);
  const examListRef = useRef(null);

  const load = useCallback(() => {
    if (!userId) return Promise.resolve();
    return fetchCertificates(userId)
      .then((d) => {
        setCertificates(d.certificates || []);
        setExams(d.exams || []);
      })
      .catch(() => {});
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  const certByTrack = useMemo(() => {
    const map = {};
    for (const c of certificates) map[c.trackId] = c;
    return map;
  }, [certificates]);

  const filtered = exams.filter((e) => {
    const matchesQuery = e.name.toLowerCase().includes(query.toLowerCase());
    const matchesStatus =
      status === "All" ||
      (status === "Earned" && e.earned) ||
      (status === "Not earned" && !e.earned);
    return matchesQuery && matchesStatus;
  });

  const scrollToExams = () =>
    examListRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  const openExam = (e) =>
    setExam({ open: true, trackId: e.trackId, trackName: e.name });

  return (
    <AccountLayout active="Certificates">
      <div>
        <h1 className="text-[26px] font-bold text-slate-900 mb-1">Certificates</h1>
        <p className="text-[14px] text-slate-600 mb-1">
          Document your knowledge with a CodeLearn Certificate!
        </p>
        <p className="text-[14px] text-slate-600 mb-4">
          You can take certification exams in a variety of topics. The exam is online and if you
          pass, you will earn a Certificate of Completion.
        </p>

        <div className="flex items-center gap-4 mb-6">
          <button
            onClick={scrollToExams}
            className="bg-green-600 hover:bg-green-700 text-white text-[14px] font-semibold px-5 py-2.5 rounded-md"
          >
            Browse Exams
          </button>
          <button
            onClick={scrollToExams}
            className="text-green-600 text-[14px] font-semibold flex items-center gap-1 hover:underline"
          >
            <ArrowDown className="w-4 h-4" /> Akses Semua Ujian
          </button>
        </div>

        {certificates.length > 0 && (
          <div className="bg-white rounded-lg border border-slate-200 p-5 mb-5">
            <h2 className="text-[17px] font-bold text-slate-900 mb-3">Sertifikat Kamu</h2>
            <div className="space-y-2">
              {certificates.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center gap-4 px-4 py-3 bg-green-50 border border-green-100 rounded-lg"
                >
                  <TrackIcon name={c.trackName || "Code"} size={40} className="shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-[12px] text-slate-400">Sertifikat</p>
                    <p className="text-[15px] font-semibold text-slate-900">{c.trackName}</p>
                  </div>
                  <span className="text-[12px] text-slate-500 whitespace-nowrap">
                    {c.quizScore != null ? `${c.quizScore}%` : ""} ·{" "}
                    {c.issuedAt ? new Date(c.issuedAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : ""}
                  </span>
                  <button
                    onClick={() => setViewingCert(c)}
                    className="flex items-center gap-1 border border-green-300 hover:bg-green-100 text-[13px] font-semibold text-green-700 px-3 py-1.5 rounded-md whitespace-nowrap"
                  >
                    <Award className="w-4 h-4" /> View
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div ref={examListRef} className="bg-white rounded-lg border border-slate-200 scroll-mt-6">
          <div className="flex flex-wrap items-center gap-3 px-4 pt-3 pb-2 border-b border-slate-100">
            <div className="ml-auto flex items-center gap-2">
              <span className="text-[13px] text-slate-500">Status</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="text-[13px] border border-slate-200 rounded-md px-2 py-1 text-slate-600"
              >
                <option>All</option>
                <option>Earned</option>
                <option>Not earned</option>
              </select>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter by name..."
                  className="text-[13px] border border-slate-200 rounded-md pl-8 pr-3 py-1.5 w-44 focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {filtered.map((examItem) => {
              const cert = certByTrack[examItem.trackId];
              const earned = examItem.earned || Boolean(cert);
              return (
                <div key={examItem.trackId} className="flex items-center gap-4 px-4 py-3">
                  <TrackIcon name={examItem.name} size={40} className="shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-[12px] text-slate-400">Ujian</p>
                    <p className="text-[15px] font-semibold text-slate-900">{examItem.name}</p>
                  </div>
                  {earned && (
                    <span className="bg-green-100 text-green-700 text-[10px] font-bold px-2 py-1 rounded-full">
                      EARNED
                    </span>
                  )}
                  <button
                    onClick={() => (earned && cert ? setViewingCert(cert) : openExam(examItem))}
                    className="border border-slate-300 hover:bg-slate-50 text-[13px] font-semibold text-slate-700 px-4 py-1.5 rounded-md whitespace-nowrap"
                  >
                    {earned && cert ? "Lihat Sertifikat" : "Ambil Sertifikat"}
                  </button>
                </div>
              );
            })}
            {filtered.length === 0 && (
              <p className="text-center text-slate-400 text-[14px] py-10">
                Tidak ada ujian yang cocok.
              </p>
            )}
          </div>
        </div>
      </div>

      <HtmlTestModal
        open={exam.open}
        onClose={() => setExam((e) => ({ ...e, open: false }))}
        userId={userId}
        mode="certification"
        trackId={exam.trackId}
        trackName={exam.trackName}
        onFinished={() => load()}
      />

      <CertificateModal certificate={viewingCert} onClose={() => setViewingCert(null)} />
    </AccountLayout>
  );
}

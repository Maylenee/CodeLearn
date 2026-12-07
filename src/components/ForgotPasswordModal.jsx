import { useEffect, useRef, useState } from "react";

import { postJson } from "../api.js";

const OTP_LENGTH = 6;
const STEP_TITLE = {
  email: ["Lupa", "password"],
  otp: ["Masukkan", "kode"],
  password: ["Password", "baru"],
  done: ["Berhasil", "!"],
};

const inputCls =
  "w-full text-sm border border-slate-300 rounded-md px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-green-600";
const btnCls =
  "w-full bg-emerald-500 text-white text-sm font-bold py-2.5 rounded-md hover:bg-emerald-600 disabled:opacity-60";

export default function ForgotPasswordModal({
  initialEmail = "",
  onClose = () => {},
  onBack = () => {},
}) {
  const [step, setStep] = useState("email");
  const [email, setEmail] = useState(initialEmail);
  const [digits, setDigits] = useState(Array(OTP_LENGTH).fill(""));
  const [resetToken, setResetToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const boxes = useRef([]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  useEffect(() => {
    if (step === "otp") boxes.current[0]?.focus();
  }, [step]);

  const run = async (fn) => {
    setError("");
    setLoading(true);
    try {
      await fn();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const sendCode = (e) => {
    e?.preventDefault();
    if (!email.trim()) return setError("Email wajib diisi.");
    return run(async () => {
      const data = await postJson("/api/auth/forgot", { email });
      setCooldown(data.cooldown || 60);
      setDigits(Array(OTP_LENGTH).fill(""));
      setStep("otp");
    });
  };

  const verifyCode = (e) => {
    e?.preventDefault();
    const otp = digits.join("");
    if (otp.length < OTP_LENGTH) return setError("Lengkapi 6 digit kode OTP.");
    return run(async () => {
      const data = await postJson("/api/auth/verify-otp", { email, otp });
      setResetToken(data.reset_token);
      setStep("password");
    });
  };

  const savePassword = (e) => {
    e.preventDefault();
    if (password.length < 6) return setError("Password minimal 6 karakter.");
    if (password !== confirm) return setError("Konfirmasi password tidak sama.");
    return run(async () => {
      await postJson("/api/auth/reset", { email, reset_token: resetToken, password });
      setStep("done");
    });
  };

  const setDigit = (i, value) => {
    const d = value.replace(/\D/g, "").slice(-1);
    setDigits((prev) => prev.map((x, idx) => (idx === i ? d : x)));
    if (d && i < OTP_LENGTH - 1) boxes.current[i + 1]?.focus();
  };

  const onKeyDown = (i, e) => {
    if (e.key === "Backspace" && !digits[i] && i > 0) boxes.current[i - 1]?.focus();
    if (e.key === "ArrowLeft" && i > 0) boxes.current[i - 1]?.focus();
    if (e.key === "ArrowRight" && i < OTP_LENGTH - 1) boxes.current[i + 1]?.focus();
  };

  const onPaste = (e) => {
    const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
    if (!text) return;
    e.preventDefault();
    setDigits(Array.from({ length: OTP_LENGTH }, (_, i) => text[i] || ""));
    boxes.current[Math.min(text.length, OTP_LENGTH - 1)]?.focus();
  };

  const [a, b] = STEP_TITLE[step];

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex justify-end" onClick={onClose}>
      <div
        className="bg-white h-full w-full max-w-sm shadow-2xl overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 pt-6">
          <p className="text-xl font-black">
            {a} <span className="text-emerald-500">{b}</span>
          </p>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 text-xl leading-none"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {step === "email" && (
          <form className="px-6 mt-4 space-y-4" onSubmit={sendCode}>
            <p className="text-sm text-slate-600">
              Masukkan email akunmu. Kami kirim kode OTP 6 digit untuk mengatur ulang password.
            </p>
            <div>
              <label className="block text-[13px] font-semibold text-slate-700 mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter email"
                autoFocus
                className={inputCls}
              />
            </div>
            {error && <p className="text-[13px] text-red-600">{error}</p>}
            <button type="submit" disabled={loading} className={btnCls}>
              {loading ? "Mengirim…" : "Kirim kode OTP"}
            </button>
          </form>
        )}

        {step === "otp" && (
          <form className="px-6 mt-4 space-y-4" onSubmit={verifyCode}>
            <p className="text-sm text-slate-600">
              Kode 6 digit sudah dikirim ke{" "}
              <span className="font-semibold text-slate-800">{email}</span>. Cek juga folder spam.
            </p>
            <div className="flex gap-2 justify-between" onPaste={onPaste}>
              {digits.map((d, i) => (
                <input
                  key={i}
                  ref={(el) => (boxes.current[i] = el)}
                  value={d}
                  onChange={(e) => setDigit(i, e.target.value)}
                  onKeyDown={(e) => onKeyDown(i, e)}
                  inputMode="numeric"
                  autoComplete={i === 0 ? "one-time-code" : "off"}
                  maxLength={1}
                  aria-label={`Digit ${i + 1}`}
                  className="w-11 h-12 text-center text-lg font-bold font-mono border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-600"
                />
              ))}
            </div>
            {error && <p className="text-[13px] text-red-600">{error}</p>}
            <button type="submit" disabled={loading} className={btnCls}>
              {loading ? "Memeriksa…" : "Verifikasi"}
            </button>
            <p className="text-[13px] text-slate-500 text-center">
              Tidak menerima kode?{" "}
              {cooldown > 0 ? (
                <span className="text-slate-400">Kirim ulang dalam {cooldown} dtk</span>
              ) : (
                <button
                  type="button"
                  onClick={sendCode}
                  disabled={loading}
                  className="text-green-600 font-semibold"
                >
                  Kirim ulang
                </button>
              )}
            </p>
            <p className="text-[13px] text-center">
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setStep("email");
                }}
                className="text-slate-500 hover:text-slate-700"
              >
                Ganti email
              </button>
            </p>
          </form>
        )}

        {step === "password" && (
          <form className="px-6 mt-4 space-y-4" onSubmit={savePassword}>
            <p className="text-sm text-slate-600">Buat password baru untuk akunmu.</p>
            <div>
              <label className="block text-[13px] font-semibold text-slate-700 mb-1.5">
                Password baru
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                autoFocus
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-[13px] font-semibold text-slate-700 mb-1.5">
                Ulangi password
              </label>
              <input
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Ulangi password baru"
                className={inputCls}
              />
            </div>
            {error && <p className="text-[13px] text-red-600">{error}</p>}
            <button type="submit" disabled={loading} className={btnCls}>
              {loading ? "Menyimpan…" : "Simpan password"}
            </button>
          </form>
        )}

        {step === "done" && (
          <div className="px-6 mt-8">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 font-bold">
                ✓
              </span>
              <p className="text-sm text-slate-700">
                Password berhasil diubah. Silakan login dengan password baru.
              </p>
            </div>
            <button onClick={() => onBack(email)} className={`mt-6 ${btnCls}`}>
              Kembali ke Sign In
            </button>
          </div>
        )}

        {step !== "done" && (
          <p className="px-6 mt-5 text-[13px] text-slate-500">
            Ingat password?{" "}
            <span
              className="text-green-600 font-semibold cursor-pointer"
              onClick={() => onBack(email)}
            >
              Sign In
            </span>
          </p>
        )}
        <div className="h-6" />
      </div>
    </div>
  );
}

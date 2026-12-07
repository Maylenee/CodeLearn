import { useState } from "react";
import { signInWithPopup } from "firebase/auth";
import { firebaseAuth, googleProvider } from "../firebase.js";

import { postJson } from "../api.js";
import ForgotPasswordModal from "./ForgotPasswordModal.jsx";
function GoogleIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20H24v8h11.3C33.7 32.9 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.5 6.1 29.5 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.7-.4-4z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.5 6.1 29.5 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 10-2 13.6-5.2l-6.3-5.3C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.1-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20H24v8h11.3c-.8 2.2-2.2 4.2-4 5.6l6.3 5.3C40.9 35.6 44 30.2 44 24c0-1.3-.1-2.7-.4-4z" />
    </svg>
  );
}

async function loginUser(payload) {
  return (await postJson("/api/auth/login", payload)).user;
}

export default function SignInModal({
  onClose = () => {},
  onSignUp = () => {},
  onLoggedIn = () => {},
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [forgot, setForgot] = useState(false);

  const handleGoogle = async () => {
    setError("");
    setGoogleLoading(true);
    try {
      const cred = await signInWithPopup(firebaseAuth, googleProvider);
      const idToken = await cred.user.getIdToken();
      const data = await postJson("/api/auth/google", { idToken });
      setSuccess(true);
      setTimeout(() => onLoggedIn(data.user), 700);
    } catch (err) {
      const hints = {
        "auth/configuration-not-found":
          "Google Sign-In belum diaktifkan. Buka Firebase Console > Authentication > Sign-in method > aktifkan provider Google.",
        "auth/unauthorized-domain":
          "Domain ini belum ada di Firebase Console > Authentication > Settings > Authorized domains.",
        "auth/popup-closed-by-user": "Login dibatalkan.",
        "auth/popup-blocked": "Popup diblokir browser. Izinkan popup lalu coba lagi.",
        "auth/operation-not-allowed":
          "Provider belum diaktifkan di Firebase Console > Authentication > Sign-in method.",
      };
      setError(hints[err?.code] || err.message || "Login Google gagal.");
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!email || !password) {
      setError("Email dan password wajib diisi.");
      return;
    }
    setLoading(true);
    try {
      const user = await loginUser({ email, password });
      setSuccess(true);
      setTimeout(() => onLoggedIn(user), 700);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (forgot) {
    return (
      <ForgotPasswordModal
        initialEmail={email}
        onClose={onClose}
        onBack={(e) => {
          if (e) setEmail(e);
          setPassword("");
          setError("");
          setForgot(false);
        }}
      />
    );
  }

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex justify-end" onClick={onClose}>
      <div
        className="bg-white h-full w-full max-w-sm shadow-2xl overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 pt-6">
          <p className="text-xl font-black">
            Sign <span className="text-emerald-500">in</span>
          </p>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 text-xl leading-none"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <p className="px-6 mt-2 text-sm text-slate-600">Get access to more learning features</p>

        <p className="px-6 mt-4 text-[13px] text-slate-500">
          Don&apos;t have an account?{" "}
          <span className="text-green-600 font-semibold cursor-pointer" onClick={onSignUp}>
            Register
          </span>
        </p>

        <div className="px-6 mt-5 flex items-center gap-4">
          <span className="flex-1 h-px bg-slate-200" />
          <span className="text-xs text-slate-400">or</span>
          <span className="flex-1 h-px bg-slate-200" />
        </div>

        {success ? (
          <p className="px-6 mt-6 text-sm text-emerald-600 font-semibold">
            Login berhasil! Mengalihkan…
          </p>
        ) : (
          <form className="px-6 mt-5 space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="block text-[13px] font-semibold text-slate-700 mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter email"
                className="w-full text-sm border border-slate-300 rounded-md px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-green-600"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[13px] font-semibold text-slate-700">Password</label>
                <span
                  className="text-[11px] text-green-600 font-semibold cursor-pointer"
                  onClick={() => setForgot(true)}
                >
                  Forgot your password?
                </span>
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full text-sm border border-slate-300 rounded-md px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-green-600"
              />
            </div>
            {error && <p className="text-[13px] text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-emerald-500 text-white text-sm font-bold py-2.5 rounded-md hover:bg-emerald-600 disabled:opacity-60"
            >
              {loading ? "Memproses…" : "Sign In"}
            </button>
          </form>
        )}

        <div className="px-6 mt-6 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={handleGoogle}
            disabled={googleLoading || loading}
            title="Sign in with Google"
            className="w-9 h-9 rounded-full border border-slate-200 flex items-center justify-center hover:bg-slate-50 disabled:opacity-60"
          >
            <GoogleIcon />
          </button>
        </div>
        <div className="h-4" />
      </div>
    </div>
  );
}

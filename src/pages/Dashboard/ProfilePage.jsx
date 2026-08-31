import React, { useState, useEffect } from "react";
import AccountLayout from "../../components/layout/AccountLayout";
import { Avatar } from "../../components/avatar/Avatar";
import { AVATAR_BASES } from "../../components/avatar/avatars";
import { broadcastAuth, AUTH_EVENT } from "../../auth";

async function postJson(path, body, method = "POST") {
  const res = await fetch(path, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Terjadi kesalahan.");
  return data;
}

async function fetchProfile(userId) {
  const res = await fetch(`/api/dashboard/profile?userId=${encodeURIComponent(userId)}`);
  if (!res.ok) throw new Error(`/api/dashboard/profile ${res.status}`);
  return res.json();
}

async function updateProfile(payload) {
  const res = await fetch(`/api/dashboard/profile`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Gagal update profil.");
  return data.user;
}

function Toggle({ checked, onChange }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`w-11 h-6 rounded-full transition-colors relative shrink-0 ${
        checked ? "bg-green-500" : "bg-slate-300"
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  );
}

function Field({ label, required, children, hint }) {
  return (
    <div>
      <label className="block text-[14px] font-medium text-slate-800 mb-1.5">
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
      {hint && <p className="text-[12px] text-slate-500 mt-1.5">{hint}</p>}
    </div>
  );
}

function AvatarEditor({ open, initialStyle, initialUrl, onClose, onSave }) {
  const [style, setStyle] = useState(initialStyle || "cat");
  const [url, setUrl] = useState(initialUrl || null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setStyle(initialStyle || "cat");
      setUrl(initialUrl || null);
    }
  }, [open, initialStyle, initialUrl]);

  if (!open) return null;

  const pickAnimal = (id) => {
    setStyle(id);
    setUrl(null);
  };

  const onFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setUrl(reader.result);
    reader.readAsDataURL(file);
  };

  const save = async () => {
    setBusy(true);
    try {
      await onSave({ avatarStyle: style, avatarUrl: url });
      onClose();
    } catch (err) {
      alert(err.message || "Gagal menyimpan avatar.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-2xl w-full max-w-md p-6">
        <h3 className="text-lg font-bold text-slate-900 mb-4">Ubah avatar</h3>

        <div className="flex justify-center mb-4">
          <Avatar style={style} url={url} size={96} />
        </div>

        <p className="text-[13px] font-semibold text-slate-700 mb-2">Pilih hewan</p>
        <div className="flex flex-wrap gap-3 mb-5">
          {AVATAR_BASES.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => pickAnimal(b.id)}
              className={`rounded-full p-0.5 transition ${
                style === b.id && !url ? "ring-2 ring-green-500" : "ring-1 ring-slate-200 hover:ring-slate-300"
              }`}
            >
              <Avatar style={b.id} size={44} />
            </button>
          ))}
        </div>

        <label className="block text-[13px] font-semibold text-slate-700 mb-2">
          Atau unggah gambar
        </label>
        <input
          type="file"
          accept="image/*"
          onChange={onFile}
          className="block w-full text-[13px] text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-slate-700 mb-5"
        />

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-md text-[14px] font-medium text-slate-600 hover:bg-slate-100"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={save}
            disabled={busy}
            className="bg-green-600 hover:bg-green-700 disabled:bg-slate-300 text-white font-semibold text-[14px] px-5 py-2 rounded-md"
          >
            {busy ? "Menyimpan…" : "Simpan"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const [userId] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("codelearn_user") || "null")?.id || null;
    } catch {
      return null;
    }
  });
  const [showProfile, setShowProfile] = useState(false);
  const [showCerts, setShowCerts] = useState(false);
  const [showSpaces, setShowSpaces] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [nickname, setNickname] = useState("");
  const [avatarStyle, setAvatarStyle] = useState("cat");
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [saving, setSaving] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);

  const profileLink = nickname
    ? `https://www.codelearn.dev/u/${encodeURIComponent(nickname)}`
    : "https://www.codelearn.dev/u/";

  useEffect(() => {
    if (!userId) return;
    let alive = true;
    const load = () =>
      fetchProfile(userId)
        .then((d) => {
          if (!alive || !d.user) return;
          const u = d.user;
          // Read localStorage fresh for cross-tab sync (localStorage wins for avatar)
          let storedAvatarStyle = null;
          let storedAvatarUrl = null;
          try {
            const stored = JSON.parse(localStorage.getItem("codelearn_user") || "{}");
            storedAvatarStyle = stored?.avatarStyle || null;
            storedAvatarUrl = stored?.avatarUrl || null;
          } catch {}
          setFirstName(u.firstName || "");
          setLastName(u.lastName || "");
          setEmail(u.email || "");
          setNickname(u.nickname || "");
          setAvatarStyle(storedAvatarStyle ?? u.avatarStyle ?? u.avatar_style ?? "cat");
          setAvatarUrl(storedAvatarUrl ?? u.avatarUrl ?? u.avatar_url ?? null);
          setShowProfile(!!u.showProfile);
          setShowCerts(!!u.showCerts);
          setShowSpaces(!!u.showSpaces);
        })
        .catch(() => {});
    load();
    const onAuth = () => load();
    const onStorage = (e) => {
      if (!e.key || e.key === "codelearn_user") load();
    };
    window.addEventListener(AUTH_EVENT, onAuth);
    window.addEventListener("storage", onStorage);
    return () => {
      alive = false;
      window.removeEventListener(AUTH_EVENT, onAuth);
      window.removeEventListener("storage", onStorage);
    };
  }, [userId]);

  const syncStored = (patch) => {
    try {
      const stored = JSON.parse(localStorage.getItem("codelearn_user") || "{}");
      localStorage.setItem("codelearn_user", JSON.stringify({ ...stored, ...patch }));
    } catch {}
    broadcastAuth();
  };

  const handleSave = async () => {
    if (!userId) return;
    setSaving(true);
    try {
      const user = await updateProfile({ userId, firstName, lastName, nickname });
      setNickname(user.nickname || nickname);
      syncStored(user);
    } catch (e) {
      alert(e.message || "Gagal menyimpan.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (key, value, setter) => {
    setter(value);
    if (!userId) return;
    try {
      await updateProfile({ userId, [key]: value });
    } catch (e) {
      alert(e.message || "Gagal menyimpan pengaturan.");
      setter(!value);
    }
  };

  const handleAvatarSave = async ({ avatarStyle: s, avatarUrl: u }) => {
    if (!userId) return;
    const user = await updateProfile({ userId, avatarStyle: s, avatarUrl: u });
    setAvatarStyle(s);
    setAvatarUrl(u);
    syncStored({ avatarStyle: s, avatarUrl: u });
  };

  const copyLink = () => {
    if (!nickname) return;
    navigator.clipboard?.writeText(profileLink).then(
      () => alert("Link profil disalin!"),
      () => {}
    );
  };

  return (
    <AccountLayout active="Profile">
      <div className="bg-white rounded-lg border border-slate-200 max-w-4xl mx-auto p-8">
        <div className="flex items-start justify-between mb-6">
          <div className="flex items-center gap-5">
            <div className="relative">
              <Avatar style={avatarStyle} url={avatarUrl} size={96} />
              <button
                type="button"
                onClick={() => setEditorOpen(true)}
                title="Ubah avatar"
                className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-white border border-slate-300 shadow flex items-center justify-center text-slate-600 hover:bg-slate-50"
              >
                ✏️
              </button>
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-[26px] font-bold text-slate-900">
                  {firstName} {lastName}
                </h1>
              </div>
              <p className="text-[14px] text-slate-500">@{nickname || "—"}</p>
            </div>
          </div>
          <button
            onClick={handleSave}
            disabled={saving}
            className="bg-green-600 hover:bg-green-700 disabled:bg-slate-300 text-white font-semibold text-[14px] px-5 py-2.5 rounded-md"
          >
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>

        <h2 className="text-[19px] font-bold text-slate-900 mb-4">Basic information</h2>
        <div className="space-y-5 mb-6">
          <Field
            label="CodeLearn Nickname"
            hint="Your nickname will appear on the League and be visible to others."
          >
            <input
              value={nickname}
              onChange={(e) => setNickname(e.target.value.toLowerCase())}
              placeholder="Enter your CodeLearn Nickname"
              className="w-full border border-slate-300 rounded-md px-3.5 py-2.5 text-[14px] focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </Field>

          <Field label="Profile URL">
            <div className="flex gap-2">
              <input
                readOnly
                value={profileLink}
                className="flex-1 border border-slate-300 rounded-md px-3.5 py-2.5 text-[14px] text-slate-500 bg-slate-50"
              />
              <button
                onClick={copyLink}
                className="bg-green-600 hover:bg-green-700 text-white text-[14px] font-semibold px-5 rounded-md whitespace-nowrap"
              >
                Copy link
              </button>
            </div>
          </Field>
        </div>

        <div className="divide-y divide-slate-100 border-t border-slate-100">
          <div className="flex items-center gap-3 py-4">
            <Toggle checked={showProfile} onChange={(v) => handleToggle("showProfile", v, setShowProfile)} />
            <span className="text-[15px] font-medium text-slate-800">Show profile</span>
          </div>

          <div className="py-4">
            <div className="flex items-center gap-3">
              <Toggle checked={showCerts} onChange={(v) => handleToggle("showCerts", v, setShowCerts)} />
              <span className="text-[15px] font-medium text-slate-800 flex-1">
                Show Certificates in Profile
              </span>
              <span className="text-slate-400">›</span>
            </div>
            <p className="text-[13px] text-slate-500 mt-1.5 ml-[52px]">
              Show the certificates you've earned on your CodeLearn profile.
            </p>
          </div>

          <div className="py-4">
            <div className="flex items-center gap-3">
              <Toggle checked={showSpaces} onChange={(v) => handleToggle("showSpaces", v, setShowSpaces)} />
              <span className="text-[15px] font-medium text-slate-800 flex-1">
                Show Spaces in Profile
              </span>
              <span className="text-slate-400">›</span>
            </div>
            <p className="text-[13px] text-slate-500 mt-1.5 ml-[52px]">
              Show the spaces you've created on your CodeLearn profile.
            </p>
          </div>
        </div>

        <h2 className="text-[19px] font-bold text-slate-900 mt-8 mb-4">Account information</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-2">
          <Field label="First Name" required>
            <input
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="w-full border border-slate-300 rounded-md px-3.5 py-2.5 text-[14px] focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </Field>
          <Field label="Last Name" required>
            <input
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="w-full border border-slate-300 rounded-md px-3.5 py-2.5 text-[14px] focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </Field>
        </div>
        <p className="text-[12px] text-slate-500 mb-5">
          The name you enter here will appear on your certificates.
        </p>

        <Field label="Email" required>
          <input
            readOnly
            value={email}
            placeholder="email@example.com"
            className="w-full border border-slate-300 rounded-md px-3.5 py-2.5 text-[14px] text-slate-500 bg-slate-50"
          />
        </Field>
        <div className="bg-slate-100 rounded-md px-4 py-3 mt-3 text-[13px] font-medium text-slate-700">
          Email is managed by your account.
        </div>

        <label className="flex items-center gap-2.5 mt-5 text-[14px] text-slate-700">
          <input
            type="checkbox"
            className="w-4 h-4 rounded border-slate-300 text-green-600 focus:ring-green-500"
          />
          Email me with news and updates
        </label>

        <h2 className="text-[19px] font-bold text-slate-900 mt-8 mb-3">Password</h2>
        <button className="border border-slate-300 hover:bg-slate-50 text-[14px] font-semibold text-slate-800 px-5 py-2.5 rounded-md">
          Reset password
        </button>

        <h2 className="text-[19px] font-bold text-red-600 mt-8 mb-3">Delete Account</h2>
        <button className="border border-red-300 text-red-600 hover:bg-red-50 text-[14px] font-semibold px-5 py-2.5 rounded-md">
          Delete My Account
        </button>
      </div>

      <AvatarEditor
        open={editorOpen}
        initialStyle={avatarStyle}
        initialUrl={avatarUrl}
        onClose={() => setEditorOpen(false)}
        onSave={handleAvatarSave}
      />
    </AccountLayout>
  );
}

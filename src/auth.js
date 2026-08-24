import { useEffect, useState } from "react";

export const AUTH_EVENT = "codelearn:auth-changed";
export const OPEN_SIGNIN_EVENT = "codelearn:open-signin";
export const PROGRESS_EVENT = "codelearn:progress-updated";

export function broadcastAuth() {
  window.dispatchEvent(new Event(AUTH_EVENT));
}

export function openSignIn() {
  window.dispatchEvent(new Event(OPEN_SIGNIN_EVENT));
}

export function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem("codelearn_user") || "null");
  } catch {
    return null;
  }
}

export function useCurrentUser() {
  const [user, setUser] = useState(() => getCurrentUser());
  useEffect(() => {
    const sync = () => setUser(getCurrentUser());
    window.addEventListener("storage", sync);
    window.addEventListener(AUTH_EVENT, sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(AUTH_EVENT, sync);
    };
  }, []);
  return user;
}

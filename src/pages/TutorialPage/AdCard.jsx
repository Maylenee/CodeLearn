import { FacebookIcon, GithubIcon } from "../../components/SocialIcons";
import Logo from "../../components/Logo";
import { useCurrentUser } from "../../auth";

export default function AdCard() {
  const user = useCurrentUser();
  if (user) return null;
  return (
    <div className="bg-white border border-slate-200 rounded p-4 flex flex-col items-center text-center gap-2">
      <span className="text-lg font-black flex items-center gap-1">
        <Logo className="h-5 w-auto" />
      </span>
      <p className="text-xs text-slate-500">Sign in to track your progress and earn XP.</p>
      <button
        type="button"
        className="w-full bg-emerald-500 text-white text-sm font-semibold py-2 rounded hover:bg-emerald-600"
      >
        Sign In
      </button>
      <div className="flex gap-2 mt-1">
        <span className="w-7 h-7 rounded bg-slate-100 flex items-center justify-center text-xs font-bold">
          G
        </span>
        <FacebookIcon className="text-slate-400 mt-1.5" />
        <GithubIcon className="text-slate-400 mt-1.5" />
      </div>
      <p className="text-[11px] text-slate-400 mt-1">No account? Register</p>
    </div>
  );
}

import React, { useState, useEffect } from "react";
import { ArrowLeft, RotateCcw, Lightbulb, Check } from "lucide-react";

const defaultCode = `<!doctype html>
<html>
  <body>
  </body>
</html>`;

export default function ChallengeCodeEditor({ challenge, userId, onBack = () => {} }) {
  const [code, setCode] = useState(defaultCode);
  const [output, setOutput] = useState("");
  const [requirements, setRequirements] = useState([]);
  const [hint, setHint] = useState("");
  const [hintVisible, setHintVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!challenge) {
      setLoading(false);
      return;
    }

    // Use challenge data passed from CodeChallenges directly (includes hint, requirements, example)
    if (challenge.requirements && challenge.requirements.length > 0) {
      setRequirements(challenge.requirements.map(r => ({ ...r, done: false })));
    }
    if (challenge.hint) {
      setHint(challenge.hint);
    }
    setLoading(false);

    // Also fetch progress from API
    if (userId) {
      fetch(`/api/dashboard/challenges?userId=${encodeURIComponent(userId)}`)
        .then(r => r.ok ? r.json() : null)
        .then(data => {
          if (!data?.sections) return;
          const section = data.sections.find(s => s.slug === challenge.slug);
          if (section) {
            if (section.hint) setHint(section.hint);
            if (section.requirements?.length) {
              setRequirements(section.requirements.map(r => ({ ...r, done: false })));
            }
          }
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [challenge, userId]);

  const runCode = () => setOutput(code);

  const submitCode = async () => {
    if (!challenge?.slug || !userId) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/dashboard/challenges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, sectionSlug: challenge.slug, code }),
      });
      const data = await res.json();
      if (data.passed) {
        setResult({ passed: true, checks: data.checks });
        if (data.checks) {
          setRequirements(data.checks.map(c => ({ ...c, done: c.done })));
        }
      } else {
        setResult({ passed: false, checks: data.checks });
        if (data.checks) {
          setRequirements(data.checks.map(c => ({ ...c, done: c.done })));
        }
      }
    } catch (e) {
      setResult({ passed: false, error: e.message });
    } finally {
      setSubmitting(false);
    }
  };

  if (!challenge) {
    return (
      <div className="h-screen flex items-center justify-center bg-white">
        <p className="text-slate-500">No challenge selected</p>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-white text-slate-800">
      <div className="grid grid-cols-3 items-center px-6 py-3 border-b border-slate-200">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 justify-self-start"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Challenges
        </button>

        <div className="justify-self-center text-center">
          <h1 className="font-bold text-slate-900">{challenge?.title || "Challenge"}</h1>
          <p className="text-xs text-slate-500">HTML Code Challenge</p>
        </div>

        <div className="justify-self-end flex items-center gap-3">
          <button
            onClick={() => setHintVisible(!hintVisible)}
            className="flex items-center gap-1 text-sm text-amber-600 hover:text-amber-700"
          >
            <Lightbulb className="w-4 h-4" />
            {hintVisible ? "Hide Hint" : "Hint"}
          </button>
          <button
            onClick={submitCode}
            disabled={submitting}
            className="flex items-center gap-2 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white font-semibold text-sm px-6 py-2 rounded-md transition"
          >
            {submitting ? "Checking..." : "Submit"}
            <span className="text-xs">✓</span>
          </button>
        </div>
      </div>

      {hintVisible && hint && (
        <div className="bg-amber-50 border-b border-amber-200 px-6 py-2 text-sm text-amber-800 flex items-start gap-2">
          <Lightbulb className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{hint}</span>
        </div>
      )}

      {result && (
        <div className={`px-6 py-3 border-b border-slate-200 ${result.passed ? "bg-green-50" : "bg-red-50"}`}>
          <div className="max-w-5xl mx-auto flex items-center gap-3">
            <span className={`${result.passed ? "text-green-700" : "text-red-700"} font-semibold`}>
              {result.passed ? "✓ Challenge Passed!" : "✗ Challenge Failed"}
            </span>
            {result.checks && (
              <span className="text-sm text-slate-600">
                {result.checks.filter(c => c.done).length} / {result.checks.length} checks passed
              </span>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-1 min-h-0">
        <div className="w-80 border-r border-slate-200 overflow-y-auto bg-slate-50">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
            <span className="font-semibold text-sm">Requirements</span>
            <span className="text-xs text-slate-400">
              {requirements.filter(r => r.done).length} / {requirements.length}
            </span>
          </div>

          <div className="p-4">
            {requirements.length === 0 ? (
              <p className="text-sm text-slate-500">No requirements listed for this challenge.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {requirements.map((r, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <span className={`mt-1 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                      r.done ? "bg-green-500 border-green-500" : "border-slate-300"
                    }`}>
                      {r.done && <Check className="w-3 h-3 text-white" />}
                    </span>
                    <div>
                      <p className={`text-sm ${r.done ? "text-green-700 line-through" : "text-slate-700"}`}>
                        {r.text}
                      </p>
                      {r.example && !r.done && (
                        <div className="mt-1 p-2 bg-slate-100 rounded text-xs font-mono text-slate-600">
                          Example: <code>{r.example}</code>
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="flex-1 flex flex-col min-w-0">
          <div className="border-b border-slate-200 px-4 py-2 bg-slate-50 flex items-center justify-between">
            <span className="text-sm font-medium text-slate-700">index.html</span>
            <span className="text-xs text-slate-400">Write your code here</span>
          </div>
          <div className="flex-1 relative">
            <textarea
              value={code}
              onChange={e => setCode(e.target.value)}
              className="w-full h-full p-4 font-mono text-sm resize-none border-none outline-none"
              spellCheck={false}
              placeholder="<!-- Write your HTML code here..."
            />
          </div>
        </div>

        <div className="w-96 border-l border-slate-200 bg-white flex flex-col">
          <div className="border-b border-slate-200 px-4 py-2 bg-slate-50 flex items-center justify-between">
            <span className="text-sm font-medium text-slate-700">Output</span>
            <button
              onClick={runCode}
              className="text-xs text-slate-500 hover:text-slate-700 flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Refresh
            </button>
          </div>
          <div className="flex-1 overflow-auto p-4">
            <iframe
              srcDoc={output || code}
              className="w-full h-full border-none"
              sandbox="allow-scripts allow-same-origin"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

import React, { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, Lock } from "lucide-react";

const FALLBACK_SECTIONS = [
  {
    slug: "introduction-and-basics",
    title: "Introduction and Basics",
    hint: "Use the <h1> tag for your main heading, <p> for paragraphs, and <img> for images. Remember to add alt text for accessibility!",
    done: 0, total: 1, unlocked: true,
    requirements: [
      { id: "h1", text: 'Add a <h1> heading with the exact text "Welcome to HTML Challenge"', example: '<h1>Welcome to HTML Challenge</h1>' },
      { id: "p", text: 'Add a <p> paragraph with the exact text "This is an introduction to HTML."', example: '<p>This is an introduction to HTML.</p>' },
      { id: "img", text: 'Add an <img> tag with src="https://spaces.w3schools.com/logo_4x.png" and alt="W3Schools logo"', example: '<img src="https://spaces.w3schools.com/logo_4x.png" alt="W3Schools logo">' },
      { id: "img-width", text: 'Set the image width to 200 pixels (use style="width:200px" or width attribute)', example: '<img src="..." alt="..." style="width:200px">' },
    ],
  },
  {
    slug: "formatting-and-style",
    title: "Formatting and Style",
    hint: "Use <b> or <strong> for bold, <i> or <em> for italic, <u> for underline, and <mark> for highlighted text.",
    done: 0, total: 1, unlocked: true,
    requirements: [
      { id: "bold", text: 'Add at least one <b> or <strong> tag to make text bold', example: '<b>bold text</b>' },
      { id: "italic", text: 'Add at least one <i> or <em> tag to make text italic', example: '<i>italic text</i>' },
      { id: "underline", text: 'Add at least one <u> tag to underline text', example: '<u>underlined text</u>' },
    ],
  },
  {
    slug: "colors",
    title: "Colors",
    hint: "Use style='color:...' for text color and style='background-color:...' for background color.",
    done: 0, total: 1, unlocked: true,
    requirements: [
      { id: "text-color", text: 'Set text color to "blue" using style="color:blue"', example: '<p style="color:blue">Blue text</p>' },
      { id: "bg-color", text: 'Set background color to "yellow" using style="background-color:yellow"', example: '<p style="background-color:yellow">Yellow bg</p>' },
    ],
  },
  {
    slug: "links",
    title: "Links",
    hint: 'Use the <a> tag with href attribute to create a link. Add target="_blank" to open in a new tab.',
    done: 0, total: 1, unlocked: false,
    requirements: [
      { id: "link", text: 'Add an <a> tag with href="https://www.w3schools.com"', example: '<a href="https://www.w3schools.com">Visit W3Schools</a>' },
      { id: "target", text: 'Add target="_blank" to open the link in a new tab', example: '<a href="https://www.w3schools.com" target="_blank">Visit W3Schools</a>' },
    ],
  },
  {
    slug: "images",
    title: "Images",
    hint: "Use the <img> tag with src and alt attributes. You can use multiple images.",
    done: 0, total: 1, unlocked: false,
    requirements: [
      { id: "img1", text: 'Add an image with a valid src URL and alt attribute', example: '<img src="https://example.com/image.jpg" alt="description">' },
      { id: "img2", text: 'Add a second image with a different src and alt', example: '<img src="https://example.com/photo.png" alt="another image">' },
    ],
  },
  {
    slug: "tables",
    title: "Tables",
    hint: "Use <table>, <tr> for row, <th> for header, and <td> for data cells.",
    done: 0, total: 1, unlocked: false,
    requirements: [
      { id: "table", text: 'Create a table with at least 2 rows and 2 columns using <tr> and <td>', example: '<table><tr><td>Cell 1</td><td>Cell 2</td></tr></table>' },
      { id: "th", text: 'Add a <th> header cell in the table', example: '<th>Header</th>' },
    ],
  },
  {
    slug: "lists",
    title: "Lists",
    hint: "Use <ul> for bullet lists and <ol> for numbered lists. Each item uses <li>.",
    done: 0, total: 1, unlocked: false,
    requirements: [
      { id: "ul", text: 'Add an unordered list <ul> with at least 2 <li> items', example: '<ul><li>Item 1</li><li>Item 2</li></ul>' },
      { id: "ol", text: 'Add an ordered list <ol> with at least 2 <li> items', example: '<ol><li>First</li><li>Second</li></ol>' },
    ],
  },
  {
    slug: "more-html-elements",
    title: "More HTML Elements",
    hint: "Use <div> for block containers and <span> for inline elements. Try <br> and <hr>.",
    done: 0, total: 1, unlocked: false,
    requirements: [
      { id: "div", text: 'Add at least one <div> element', example: '<div>Content</div>' },
      { id: "span", text: 'Add at least one <span> element inside a <div>', example: '<div>Text <span>highlighted</span></div>' },
      { id: "br", text: 'Add a <br> tag for line break', example: '<br>' },
    ],
  },
  {
    slug: "logic",
    title: "Logic",
    hint: "This tests your understanding of HTML structure and nesting elements properly.",
    done: 0, total: 1, unlocked: false,
    requirements: [
      { id: "nested", text: 'Create nested <div> elements (a <div> inside another <div>)', example: '<div><div>Nested</div></div>' },
    ],
  },
  {
    slug: "forms",
    title: "Forms",
    hint: "Use <form>, <input>, <label>, <button>, <select>, and <textarea> to create a form.",
    done: 0, total: 1, unlocked: false,
    requirements: [
      { id: "form", text: 'Create a <form> with at least one <input> field', example: '<form><input type="text"></form>' },
      { id: "label", text: 'Add a <label> element connected to an input', example: '<label>Name:<input type="text"></label>' },
    ],
  },
  {
    slug: "graphics",
    title: "Graphics",
    hint: "Use the <canvas> element to draw graphics. The canvas needs width and height attributes.",
    done: 0, total: 1, unlocked: false,
    requirements: [
      { id: "canvas", text: 'Add a <canvas> element with width and height attributes', example: '<canvas width="200" height="100"></canvas>' },
    ],
  },
  {
    slug: "media",
    title: "Media",
    hint: "Use <audio> or <video> tags to add media. Use controls attribute to show play buttons.",
    done: 0, total: 1, unlocked: false,
    requirements: [
      { id: "audio", text: 'Add an <audio> tag with controls attribute', example: '<audio controls><source src="audio.mp3"></audio>' },
      { id: "video", text: 'Add a <video> tag with controls attribute', example: '<video controls><source src="video.mp4"></video>' },
    ],
  },
  {
    slug: "apis",
    title: "APIs",
    hint: "APIs connect to external data. You can use <script> tag to include JavaScript.",
    done: 0, total: 1, unlocked: false,
    requirements: [
      { id: "script", text: 'Add a <script> tag in your HTML', example: '<script>console.log("API call")</script>' },
    ],
  },
];

function SectionRow({ title, unlocked, onStart }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-4">
      <div className="flex items-center gap-3">
        <CheckCircle2 className="w-5 h-5 text-slate-300" strokeWidth={1.75} />
        <span className="font-semibold text-slate-800">{title}</span>
      </div>
      {unlocked ? (
        <button
          onClick={onStart}
          className="text-sm font-semibold text-green-600 border border-green-500 rounded-md px-4 py-2 hover:bg-green-50 transition"
        >
          Start Challenge
        </button>
      ) : (
        <button
          disabled
          className="flex items-center gap-1.5 text-sm font-semibold text-indigo-400 border border-indigo-200 rounded-md px-4 py-2 cursor-not-allowed"
        >
          <Lock className="w-3.5 h-3.5" />
          Unlock Challenge
        </button>
      )}
    </div>
  );
}

export default function CodeChallenges({ userId, onStartChallenge = () => {}, onBack = () => {} }) {
  const [sections, setSections] = useState(FALLBACK_SECTIONS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    fetch(`/api/dashboard/challenges${userId ? `?userId=${encodeURIComponent(userId)}` : ""}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data) => {
        if (alive && Array.isArray(data?.sections) && data.sections.length) {
          setSections(data.sections);
        }
      })
      .catch(() => {
        // Keep the fallback static list if the API isn't reachable yet.
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [userId]);

  const completed = sections.filter((s) => s.done >= s.total).length;
  const totalChallenges = sections.reduce((acc, s) => acc + s.total, 0);
  const nextSection = sections.find((s) => s.unlocked && s.done < s.total) || sections[0];

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-5xl mx-auto px-6 py-8">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-slate-600 font-medium mb-6 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        {/* Header card */}
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-8 py-8 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 mb-2">HTML</h1>
            <p className="text-slate-500 mb-4">
              {completed}/{totalChallenges} challenges completed
            </p>
            <div className="flex items-center gap-3">
              <button
                onClick={() => onStartChallenge(nextSection)}
                className="bg-green-600 hover:bg-green-700 text-white font-semibold text-sm px-6 py-2.5 rounded-md transition"
              >
                Start
              </button>
              <span className="text-slate-500 text-sm">
                Next Challenge: {nextSection?.title}
              </span>
            </div>
          </div>

          <div className="border-l border-slate-200 pl-8 hidden md:block">
            <p className="font-semibold text-slate-900 mb-1">Get more out of W3Schools!</p>
            <p className="text-slate-500 text-sm mb-4">Upgrade to unlock all Challenges</p>
            <button className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm px-5 py-2.5 rounded-md transition">
              Upgrade Now
            </button>
          </div>
        </div>

        {/* Sections */}
        <div className="flex flex-col gap-6">
          {sections.map((s) => (
            <div key={s.slug || s.title}>
              <div className="flex items-baseline gap-2 mb-3">
                <h2 className="font-bold text-slate-900">{s.title}</h2>
                <span className="text-slate-400 text-sm">
                  {s.done} / {s.total}
                </span>
              </div>
              <SectionRow
                title={s.title}
                unlocked={s.unlocked}
                onStart={() => onStartChallenge(s)}
              />
            </div>
          ))}
        </div>

        {loading && (
          <p className="text-center text-sm text-slate-400 mt-6">Loading your progress…</p>
        )}
      </div>
    </div>
  );
}
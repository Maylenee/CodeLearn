// /api/dashboard/challenges
//
// GET  /api/dashboard/challenges?userId=123
//      -> { sections: [{ slug, title, done, total, unlocked, requirements }] }
//
// POST /api/dashboard/challenges
//      body: { userId, sectionSlug, code }
//      -> { passed, checks: [{ text, done }] }

import { createClient } from "../../../_shared/turso.js";

const SECTIONS = [
  {
    slug: "introduction-and-basics",
    title: "Introduction and Basics",
    hint: "Use the <h1> tag for your main heading, <p> for paragraphs, and <img> for images. Remember to add alt text for accessibility!",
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
    requirements: [
      { id: "bold", text: 'Add at least one <b> or <strong> tag to make text bold', example: '<b>bold text</b>' },
      { id: "italic", text: 'Add at least one <i> or <em> tag to make text italic', example: '<i>italic text</i>' },
      { id: "underline", text: 'Add at least one <u> tag to underline text', example: '<u>underlined text</u>' },
    ],
  },
  {
    slug: "colors",
    title: "Colors",
    hint: "Use style='color:...' for text color and style='background-color:...' for background color. You can use color names like 'red' or hex codes like '#FF0000'.",
    requirements: [
      { id: "text-color", text: 'Set text color to "blue" using style="color:blue"', example: '<p style="color:blue">Blue text</p>' },
      { id: "bg-color", text: 'Set background color to "yellow" using style="background-color:yellow"', example: '<p style="background-color:yellow">Yellow bg</p>' },
    ],
  },
  {
    slug: "links",
    title: "Links",
    hint: 'Use the <a> tag with href attribute to create a link. The href should point to a URL like "https://www.w3schools.com".',
    requirements: [
      { id: "link", text: 'Add an <a> tag with href="https://www.w3schools.com" and visible text like "Visit W3Schools"', example: '<a href="https://www.w3schools.com">Visit W3Schools</a>' },
      { id: "target", text: 'Add target="_blank" to open the link in a new tab', example: '<a href="https://www.w3schools.com" target="_blank">Visit W3Schools</a>' },
    ],
  },
  {
    slug: "images",
    title: "Images",
    hint: "Use the <img> tag with src and alt attributes. You can combine multiple images or use different sources.",
    requirements: [
      { id: "img1", text: 'Add an image with a valid src URL and alt attribute', example: '<img src="https://example.com/image.jpg" alt="description">' },
      { id: "img2", text: 'Add a second image with a different src and alt', example: '<img src="https://example.com/photo.png" alt="another image">' },
    ],
  },
  {
    slug: "tables",
    title: "Tables",
    hint: "Use <table>, <tr> for table row, <th> for table header, and <td> for table data cells. Always use <thead> and <tbody>.",
    requirements: [
      { id: "table", text: 'Create a table with at least 2 rows and 2 columns using <tr> and <td>', example: '<table><tr><td>Cell 1</td><td>Cell 2</td></tr></table>' },
      { id: "th", text: 'Add a <th> header cell in the table', example: '<th>Header</th>' },
    ],
  },
  {
    slug: "lists",
    title: "Lists",
    hint: "Use <ul> for unordered (bullet) lists and <ol> for ordered (numbered) lists. Each item uses <li>.",
    requirements: [
      { id: "ul", text: 'Add an unordered list <ul> with at least 2 <li> items', example: '<ul><li>Item 1</li><li>Item 2</li></ul>' },
      { id: "ol", text: 'Add an ordered list <ol> with at least 2 <li> items', example: '<ol><li>First</li><li>Second</li></ol>' },
    ],
  },
  {
    slug: "more-html-elements",
    title: "More HTML Elements",
    hint: "Use <div> for block containers and <span> for inline elements. Try adding <br> for line break and <hr> for horizontal rule.",
    requirements: [
      { id: "div", text: 'Add at least one <div> element', example: '<div>Content</div>' },
      { id: "span", text: 'Add at least one <span> element inside a <div>', example: '<div>Text <span>highlighted</span></div>' },
      { id: "br", text: 'Add a <br> tag for line break', example: '<br>' },
    ],
  },
  {
    slug: "logic",
    title: "Logic",
    hint: "This section tests your understanding of HTML structure and nesting elements properly.",
    requirements: [
      { id: "nested", text: 'Create nested <div> elements (a <div> inside another <div>)', example: '<div><div>Nested</div></div>' },
    ],
  },
  {
    slug: "forms",
    title: "Forms",
    hint: "Use <form>, <input>, <label>, <button>, <select>, and <textarea> to create a form.",
    requirements: [
      { id: "form", text: 'Create a <form> with at least one <input> field', example: '<form><input type="text"></form>' },
      { id: "label", text: 'Add a <label> element connected to an input', example: '<label>Name:<input type="text"></label>' },
    ],
  },
  {
    slug: "graphics",
    title: "Graphics",
    hint: "Use the <canvas> element to draw graphics. The canvas needs width and height attributes.",
    requirements: [
      { id: "canvas", text: 'Add a <canvas> element with width and height attributes', example: '<canvas width="200" height="100"></canvas>' },
    ],
  },
  {
    slug: "media",
    title: "Media",
    hint: "Use <audio> or <video> tags to add media. Use controls attribute to show play buttons.",
    requirements: [
      { id: "audio", text: 'Add an <audio> tag with controls attribute', example: '<audio controls><source src="audio.mp3"></audio>' },
      { id: "video", text: 'Add a <video> tag with controls attribute', example: '<video controls><source src="video.mp4"></video>' },
    ],
  },
  {
    slug: "apis",
    title: "APIs",
    hint: "APIs connect to external data. You can use <script> tag to include JavaScript that fetches data from an API.",
    requirements: [
      { id: "script", text: 'Add a <script> tag in your HTML', example: '<script>console.log("API call")</script>' },
    ],
  },
];

function getDb(env) {
  return createClient({ url: env.TURSO_DATABASE_URL, authToken: env.TURSO_AUTH_TOKEN });
}

async function getUserProgress(db, userId) {
  if (!userId) return {};
  const { rows } = await db.execute({
    sql: "SELECT section_slug, completed, code, completed_at FROM user_challenge_progress WHERE user_id = ?",
    args: [userId],
  });
  const progress = {};
  for (const r of rows) {
    progress[r.section_slug] = { completed: r.completed, code: r.code, completed_at: r.completed_at };
  }
  return progress;
}

async function setUserProgress(db, userId, sectionSlug, completed, code) {
  if (!userId) return;
  const now = new Date().toISOString();
  if (completed) {
    await db.execute({
      sql: `INSERT INTO user_challenge_progress (id, user_id, section_slug, completed, code, completed_at, created_at, updated_at)
            VALUES (?, ?, ?, 1, ?, ?, ?, ?)
            ON CONFLICT(user_id, section_slug) DO UPDATE SET completed = 1, code = ?, completed_at = ?, updated_at = ?`,
      args: [crypto.randomUUID(), userId, sectionSlug, code, now, now, code, now, now],
    });
  }
}

function checkIntroductionAndBasics(code) {
  const checks = [
    { id: "h1", text: 'Add a <h1> heading with the exact text "Welcome to HTML Challenge"', done: /<h1[^>]*>\s*Welcome to HTML Challenge\s*<\/h1>/i.test(code) },
    { id: "p", text: 'Add a <p> paragraph with the exact text "This is an introduction to HTML."', done: /<p[^>]*>\s*This is an introduction to HTML\.\s*<\/p>/i.test(code) },
    { id: "img", text: 'Add an <img> tag with src="https://spaces.w3schools.com/logo_4x.png" and alt="W3Schools logo"', done: /<img[^>]*src=["']https:\/\/spaces\.w3schools\.com\/logo_4x\.png["'][^>]*>/i.test(code) && /<img[^>]*alt=["']W3Schools logo["'][^>]*>/i.test(code) },
    { id: "img-width", text: 'Set the image width to 200 pixels (use style="width:200px" or width attribute)', done: /style=["'][^"']*width\s*:\s*200/i.test(code) || /width=["']?200["']?/i.test(code) },
  ];
  return checks;
}

function runChecks(sectionSlug, code) {
  if (sectionSlug === "introduction-and-basics") return checkIntroductionAndBasics(code);
  // Other sections don't have automated checks defined yet — treat as pass-through.
  return [];
}

export default async function handler(req, res) {
  const db = getDb(process.env);
  try {
    if (req.method === "GET") {
      const { userId } = req.query;
      const progress = await getUserProgress(db, userId);

      let previousDone = true;
      const sections = SECTIONS.map((s) => {
        const p = progress[s.slug];
        const done = !!(p?.completed);
        const unlocked = previousDone;
        previousDone = done;
        return {
          slug: s.slug,
          title: s.title,
          hint: s.hint || null,
          requirements: s.requirements,
          done: done ? 1 : 0,
          total: 1,
          unlocked,
        };
      });

      return res.status(200).json({ sections });
    }

    if (req.method === "POST") {
      const { userId, sectionSlug, code } = req.body || {};
      if (!userId || !sectionSlug || typeof code !== "string") {
        return res.status(400).json({ error: "userId, sectionSlug and code are required" });
      }

      const section = SECTIONS.find((s) => s.slug === sectionSlug);
      if (!section) {
        return res.status(404).json({ error: `Unknown section "${sectionSlug}"` });
      }

      const checks = runChecks(sectionSlug, code);
      const passed = checks.length > 0 ? checks.every((c) => c.done) : true;

      if (passed) {
        await setUserProgress(db, userId, sectionSlug, true, code);
      }

      return res.status(200).json({ passed, checks });
    }

    res.setHeader("Allow", ["GET", "POST"]);
    return res.status(405).json({ error: `Method ${req.method} not allowed` });
  } finally {
    await db.close();
  }
}
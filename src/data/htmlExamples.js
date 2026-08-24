/* DUMMY legacy data — contoh sekarang diambil dari DB via /api/learn/examples.
   Jangan dijadikan fallback statis di ExamplesPage.
export const EXAMPLES_SECTIONS = [
  {
    title: "HTML Basic",
    items: [
      "HTML document",
      "HTML headings",
      "HTML paragraphs",
      "HTML links",
      "HTML images",
      "HTML buttons",
      "HTML lists",
      "HTML tables",
    ],
  },
  {
    title: "HTML Attributes",
    items: [
      "The href attribute",
      "The src attribute",
      "Width and height attributes",
      "The alt attribute",
      "Attribute quotes",
      "Lowercase attributes",
    ],
  },
  {
    title: "HTML Headings",
    items: ["HTML headings", "Horizontal rules"],
  },
  {
    title: "HTML Paragraphs",
    items: [
      "HTML paragraphs",
      "How to display paragraphs",
      "Poem problem, solved with the <pre> tag",
    ],
  },
  {
    title: "HTML Styles",
    items: [
      "HTML style attribute",
      "Background color",
      "Text color",
      "Fonts",
      "Text size",
      "Text alignment",
    ],
  },
  {
    title: "HTML Text Formatting",
    items: [
      "HTML formatting elements",
      "HTML <b> and <strong> elements",
      "HTML <i> and <em> elements",
      "HTML <small> element",
      "HTML <mark> element",
      "HTML <del> element",
      "HTML <ins> element",
      "HTML <sub> element",
      "HTML <sup> element",
    ],
  },
  {
    title: "HTML Quotations and Citations",
    items: [
      "HTML formatting quotation elements",
      "The quoted section with <q> tag",
      "A section quoted from another source",
      "Working with abbreviations",
      "Contact information with the <address> tag",
      "Text direction with <bdo> tag",
    ],
  },
  {
    title: "HTML Comments",
    items: ["HTML comments", "Conditional comments"],
  },
  {
    title: "HTML CSS",
    items: [
      "HTML styling with CSS",
      "Internal CSS",
      "External CSS",
      "CSS colors, fonts and sizes",
      "CSS border",
      "CSS padding",
      "CSS margin",
      "CSS Style Precedence",
    ],
  },
  {
    title: "HTML Links",
    items: [
      "Links, styled as buttons",
      "Using an image as a link",
      "Changing the color of link text",
      "An image as a link",
      "A text link to an email address",
      "Bookmarks in a page",
    ],
  },
  {
    title: "HTML Images",
    items: [
      "HTML images",
      "How to align images (left, right, center)",
      "How to add a border to an image",
      "How to float images",
      "How to add other images to an image",
      "How to add a caption to an image",
      "Image maps",
    ],
  },
  {
    title: "HTML Tables",
    items: [
      "Basic HTML table",
      "A table with collapsed borders",
      "A table with padding",
      "A table with headings",
      "A table with a caption",
      "A table with matching header colors",
      "A table with hover ability",
      "A table with different colors for row 1 and 2",
      "A table with different colors for each row",
      "A responsive table",
    ],
  },
  {
    title: "HTML Lists",
    items: [
      "An unordered HTML list",
      "An ordered HTML list",
      "An unordered HTML list with square bullets",
      "An unordered list without markers",
      "A nested HTML list",
      "A description list",
      "A horizontal list",
      "A horizontal list (as menu)",
    ],
  },
  {
    title: "HTML Block and Inline Elements",
    items: ["The <div> element", "Inserting a horizontal rule", "Joining a div element"],
  },
  {
    title: "HTML Divs Element",
    items: [
      "The <div> element",
      "Display <div> elements side-by-side",
      "Display <div> elements using floats",
    ],
  },
  {
    title: "HTML Classes",
    items: [
      "Style all elements with a specific class name",
      "Different tags can share same class",
      "Multiple classes",
    ],
  },
  {
    title: "HTML Id",
    items: ["Difference between class and id", "Reference an element with a specific id with CSS"],
  },
  {
    title: "HTML Layout",
    items: ["Layout using tags", "Layout using divs", "Layout using flexbox"],
  },
  {
    title: "HTML Iframe",
    items: ["Basic iframe example of a header page of the document"],
  },
  {
    title: "HTML Head Elements",
    items: [
      "The <title> element",
      "The HTML <style> element",
      "The HTML <link> element",
      "The HTML <meta> element - defines metadata about the document",
      "The HTML <script> element",
      "The HTML <base> element - specifies a default URL and target for all links",
    ],
  },
  {
    title: "HTML Scripts",
    items: ["The <script> element", "The <noscript> element"],
  },
  {
    title: "HTML Compound/Complex Elements",
    items: [
      "Compound/Complex element using <div>",
      "Compound/Complex element with existing formatting",
    ],
  },
  {
    title: "HTML Forms",
    items: [
      "HTML forms",
      "Text fields in a form",
      "How to add radio buttons in a form",
      "How to add checkboxes in a form",
      "How to add a submit button in a form",
      "Grouping form data",
    ],
  },
  {
    title: "HTML Form Elements",
    items: [
      "A simple HTML form",
      "HTML forms containing checkboxes",
      "Using the <select> element",
      "Using the <textarea> element",
      "Using the <button> element",
      "Using the <fieldset> element",
      "Using the <datalist> element",
    ],
  },
  {
    title: "HTML Input Types",
    items: [
      "Input type text",
      "Input type password",
      "Input type submit",
      "Input type reset",
      "Input type radio",
      "Input type checkbox",
      "Input type button",
      "Input type color",
      "Input type date",
      "Input type email",
      "Input type file",
      "Input type number",
      "Input type range",
      "Input type search",
      "Input type tel",
      "Input type time",
      "Input type url",
      "Input type week",
    ],
  },
  {
    title: "HTML Input Attributes",
    items: [
      "The value attribute",
      "The readonly attribute",
      "The disabled attribute",
      "The size attribute",
      "The maxlength attribute",
      "The min, max and step attributes",
      "The multiple attribute",
      "The pattern attribute",
      "The placeholder attribute",
      "The required attribute",
      "The autofocus attribute",
    ],
  },
  {
    title: "HTML Canvas Graphics",
    items: [
      "Draw a line on a canvas",
      "Draw a circle on a canvas",
      "Draw text on a canvas",
      "Stroke text on a canvas",
      "Draw a linear gradient on a canvas",
      "Draw a circular gradient on a canvas",
    ],
  },
  {
    title: "HTML SVG Graphics",
    items: [
      "Draw a circle",
      "Draw a rectangle",
      "Draw a rectangle with rounded corners",
      "Draw a star",
      "Draw a logo",
    ],
  },
  {
    title: "HTML Media",
    items: [
      "Auto-playing a video",
      "Playing a video with controls",
      "Automatically play, loop, and mute a video",
      "Adding subtitles to a video",
    ],
  },
  {
    title: "HTML Geolocation",
    items: ["Get the geolocation of a user"],
  },
  {
    title: "HTML Local Storage",
    items: ["Store a value (click on the button, and count)", "Store an object"],
  },
  {
    title: "HTML Web Workers",
    items: ["Count numbers with a web worker"],
  },
];

*/
/* DUMMY legacy data — lihat komentar di atas. Dinonaktifkan sebagai fallback.
export const MORE_EXAMPLES = [
  "HTML Examples",
  "CSS Examples",
  "JavaScript Examples",
  "How To Examples",
  "SQL Examples",
  "Python Examples",
  "W3.CSS Examples",
  "Bootstrap Examples",
  "PHP Examples",
  "Java Examples",
  "XML Examples",
  "jQuery Examples",
];

*/
export const EXAMPLES_SIDEBAR_NAV = [
  { label: "HTML Tutorial", link: "/learn/html" },
  { label: "HTML Reference" },
  { label: "HTML Examples", active: true },
  { label: "HTML Editor" },
  { label: "HTML Quiz", link: "/learn/html/quiz" },
  { label: "HTML Exercises", link: "/learn/html/exercises" },
  { label: "HTML Certificate" },
];

let d = "";
process.stdin.on("data", (c) => (d += c));
process.stdin.on("end", () => {
  try {
    const j = JSON.parse(d);
    console.log(
      "engine:",
      j.engine,
      "| ok:",
      j.ok,
      "| text:",
      JSON.stringify(j.text),
      "| imgLen:",
      (j.imageBase64 || "").length,
      "| err:",
      j.error || "-"
    );
  } catch (e) {
    console.log("parse-fail:", d.slice(0, 160));
  }
});

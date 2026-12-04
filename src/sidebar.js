

export function buildSidebarItems({
  lessons,
  slug,
  name,
  quizzes,
  exercises,
  references,
  lessonSlug,
  homeActive,
}) {
  const items = [];
  let current = null;
  let firstGroup = true;
  for (const l of lessons) {
    if (l.slug === "home") continue;
    const g = l.lesson_group || current || `${name} Tutorial`;
    if (g !== current) {
      if (firstGroup) {
        firstGroup = false;
      } else if (g.toLowerCase() !== `${name} tutorial`.toLowerCase()) {
        items.push({ type: "group", label: g });
      }
      current = g;
    }
    items.push({
      label: l.title,
      link: `/learn/${slug}/${l.slug}`,
      active: lessonSlug ? l.slug === lessonSlug : false,
    });
  }

  // Practice selalu lengkap: Examples + Exercises + Quiz untuk setiap topic.
  const linkItems = [
    { label: `${name} Examples`, link: `/learn/${slug}/examples` },
    { label: `${name} Exercises`, link: `/learn/${slug}/exercises` },
    { label: `${name} Quiz`, link: `/learn/${slug}/quiz` },
  ];
  if (linkItems.length) {
    items.push({ type: "group", label: `${name} Practice` });
    items.push(...linkItems);
  }
  if (references.length) {
    items.push({ type: "group", label: `${name} References` });
    items.push(
      ...references.map((r) => ({
        label: r.title,
        link: `/learn/${slug}/reference${r.slug ? `/${r.slug}` : ""}`,
      }))
    );
  }
  items.unshift({
    label: `${name} HOME`,
    link: `/learn/${slug}`,
    active: Boolean(homeActive),
  });
  return items;
}

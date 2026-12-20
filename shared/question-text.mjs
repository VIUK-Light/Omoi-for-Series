const escapeHtml = (text) => String(text ?? "").replace(/[&<>"']/g, (character) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[character]));

// Display copy owns the line breaks. The renderer adds no inferred boundaries.
export function questionMarkup(text) {
  return escapeHtml(text);
}

// Match only the exact text already selected by the game. Keep newlines out of
// room messages, saved decks and textContent. Short phrases can share a line
// when there is room, or wrap inside the phrase at large font sizes.
export function questionLineRenderer(layouts) {
  const byText = new Map(layouts.map(copy => [copy.replaceAll("\n", ""), copy]));
  return text => {
    const copy = byText.get(text);
    if (!copy) return questionMarkup(text);
    return copy.split("\n").map(line => `<span class="question-line">${questionMarkup(line)}</span>`).join("");
  };
}

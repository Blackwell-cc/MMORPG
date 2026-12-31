// (G4.55) Write a text only when it really changes. Chrome can leave out a text that was rewritten with the
// same words while a hovered button nearby starts a new paint layer: the number is there but not on the screen.
export function setText(el: { textContent: string | null }, text: string): void {
  if (el.textContent !== text) el.textContent = text;
}

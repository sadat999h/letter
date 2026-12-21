/* SecretMessage */
(() => {
  const button = document.querySelector("#secretButton");
  const note = document.querySelector("#secretNote");
  const set = (open) => {
    button.setAttribute("aria-expanded", String(open));
    note.classList.toggle("open", open);
    note.querySelectorAll(".sparkle").forEach((s) => s.remove());
    if (!open || App.reduced()) return;
    for (let i = 0; i < 8; i++) {
      const s = document.createElement("span");
      s.className = "sparkle";
      s.style.cssText = `left:${App.random(3, 95)}%;top:${App.random(5, 85)}%;--s:${App.random(10, 16)}px;--d:${App.random(1.5, 3)}s;--w:-${App.random(0, 2)}s`;
      note.append(s);
    }
  };
  button.addEventListener("click", () => set(button.getAttribute("aria-expanded") !== "true"));
  App.secret = { reset: () => set(false) };
})();

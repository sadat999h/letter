/* ScrollReveal (vanilla port): words fade and un-blur one after another while the
   element straightens. The caller passes the scroll progress (0 to 1), so one
   scroll position can drive several elements. */
App.scrollReveal = (el, { baseOpacity = 0.1, blurStrength = 4, baseRotation = 3, stagger = 0.05 } = {}) => {
  const original = el.textContent;
  const span = 0.5;
  const pieces = [];
  el.textContent = "";
  for (const part of original.split(/(\s+)/)) {
    if (!part.trim()) {
      el.append(part);
      continue;
    }
    const word = document.createElement("span");
    word.className = "sr-word";
    word.textContent = part;
    el.append(word);
    pieces.push(word);
  }
  const total = span + Math.max(0, pieces.length - 1) * stagger;
  const clamp = (v) => Math.min(1, Math.max(0, v));

  return {
    update(progress) {
      const at = progress * total;
      pieces.forEach((piece, i) => {
        const t = clamp((at - i * stagger) / span);
        piece.style.opacity = t >= 1 ? "" : (baseOpacity + (1 - baseOpacity) * t).toFixed(3);
        piece.style.filter = t >= 1 || !blurStrength ? "" : `blur(${(blurStrength * (1 - t)).toFixed(2)}px)`;
      });
      el.style.transform = progress >= 1 || !baseRotation ? "" : `rotate(${(baseRotation * (1 - progress)).toFixed(2)}deg)`;
    },
    destroy() {
      el.textContent = original;
      el.style.transform = "";
    },
  };
};

/* MemoryGallery */
(() => {
  const config = LETTER.gallery;
  if (!config.show || !config.photos.length) {
    document.querySelector("#gallery").hidden = true;
    return;
  }
  // The photos stay hidden until the Memories button is tapped
  const gallery = document.querySelector("#gallery");
  const button = document.createElement("button");
  button.type = "button";
  button.className = "pill";
  button.setAttribute("aria-controls", "gallery");
  button.style.cssText = "display:block;width:fit-content;margin:2rem auto";
  gallery.before(button);
  gallery.style.marginTop = "0";
  const set = (open) => {
    gallery.hidden = !open;
    button.textContent = open ? "Hide memories" : "♡ Memories";
    button.setAttribute("aria-expanded", String(open));
    if (open && !App.reduced()) {
      gallery.animate([{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }], { duration: 600, easing: "ease-out" });
    }
  };
  set(false);
  button.addEventListener("click", () => set(gallery.hidden));
  document.querySelector("#replayButton").addEventListener("click", () => set(false));

  const tilts = ["-3deg", "2deg", "-1.5deg", "3deg"];
  const placeholder = () => {
    const box = document.createElement("div");
    box.className = "placeholder";
    box.setAttribute("aria-hidden", "true");
    box.textContent = "♡";
    return box;
  };
  config.photos.forEach((photo, i) => {
    const item = document.createElement("li");
    item.className = "polaroid";
    item.style.setProperty("--tilt", tilts[i % tilts.length]);
    const figure = document.createElement("figure");
    let picture = placeholder();
    if (photo.src) {
      picture = new Image();
      picture.loading = "lazy";
      picture.decoding = "async";
      picture.alt = photo.alt || photo.caption;
      picture.onerror = () => picture.replaceWith(placeholder());
      picture.src = photo.src;
    }
    const caption = document.createElement("figcaption");
    caption.textContent = photo.caption;
    figure.append(picture, caption);
    item.append(figure);
    document.querySelector("#photos").append(item);
  });
})();

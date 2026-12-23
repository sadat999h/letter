/* MemoryGallery */
(() => {
  const config = LETTER.gallery;
  if (!config.show || !config.photos.length) {
    document.querySelector("#gallery").hidden = true;
    return;
  }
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

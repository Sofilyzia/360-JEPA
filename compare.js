for (const card of document.querySelectorAll(".comparison-case")) {
  const panel = card.querySelector(".vertical-wipe");
  const scene = card.querySelector("h4").textContent;
  for (const select of card.querySelectorAll("select[data-side]")) {
    const image = panel.querySelector('[data-view="' + select.dataset.side + '"]');
    const updateImage = () => {
      image.src = select.value;
      image.alt = select.selectedOptions[0].textContent + " prediction for " + scene;
    };
    select.addEventListener("change", updateImage);
    updateImage();
  }
  const slider = panel.querySelector("input");
  const moveDivider = () => panel.style.setProperty("--split", slider.value + "%");
  slider.addEventListener("input", moveDivider);
  moveDivider();
}

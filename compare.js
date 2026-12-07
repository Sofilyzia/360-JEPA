for (const card of document.querySelectorAll(".comparison-case")) {
  const panel = card.querySelector(".vertical-wipe");
  const scene = card.querySelector("h4").textContent;
  for (const select of card.querySelectorAll("select[data-side]")) {
    const image = panel.querySelector('[data-view="' + select.dataset.side + '"]');
    const updateImage = () => {
      image.src = select.value;
      const label = select.selectedOptions[0].textContent;
      const description = label === "GT" ? "Ground truth" : label.startsWith("Input") ? label : label + " prediction";
      image.alt = description + " for " + scene;
    };
    select.addEventListener("change", updateImage);
    updateImage();
  }
  const slider = panel.querySelector("input");
  const moveDivider = () => panel.style.setProperty("--split", slider.value + "%");
  slider.addEventListener("input", moveDivider);
  let dragging = null;
  const moveToPointer = (event) => {
    const bounds = panel.getBoundingClientRect();
    const fraction = Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width));
    slider.value = (fraction * 100).toFixed(1);
    moveDivider();
  };
  slider.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    slider.focus({preventScroll: true});
    dragging = event.pointerId;
    slider.setPointerCapture(dragging);
    moveToPointer(event);
  });
  slider.addEventListener("pointermove", (event) => {
    if (event.pointerId === dragging) moveToPointer(event);
  });
  slider.addEventListener("pointerup", (event) => {
    if (event.pointerId === dragging) moveToPointer(event);
    if (slider.hasPointerCapture(event.pointerId)) slider.releasePointerCapture(event.pointerId);
  });
  slider.addEventListener("lostpointercapture", () => { dragging = null; });
  moveDivider();
}

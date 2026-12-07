function updateDivider(slider) {
  const panel = slider.parentElement;
  const center = Number(slider.value);
  const slant = Math.min(7, center, 100 - center);
  const top = center + slant;
  const bottom = center - slant;
  panel.style.setProperty("--center", center + "%");
  panel.style.setProperty("--top", top + "%");
  panel.style.setProperty("--bottom", bottom + "%");
  const line = panel.querySelector("line");
  line.setAttribute("x1", top);
  line.setAttribute("x2", bottom);
}
for (const slider of document.querySelectorAll(".diagonal input")) {
  updateDivider(slider);
  slider.addEventListener("input", () => updateDivider(slider));
}

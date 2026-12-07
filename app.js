const element = id => document.getElementById(id);
function updateScene() {
  const room = element("room").value;
  const task = element("task").value;
  const label = task === "seg" ? "Semantic segmentation" : "Metric depth";
  element("left").src = "assets/" + room + "-rgb-input.webp";
  element("right").src = "assets/" + room + "-ours-" + task + ".webp";
  element("right").alt = "360°-JEPA " + label;
  element("rightLabel").textContent = label;
  element("caption").textContent = "Structured3D · downstream training example " + room.padStart(3, "0");
}
for (const id of ["task", "room"]) element(id).addEventListener("change", updateScene);
element("divider").addEventListener("input", e => element("stage").style.setProperty("--pos", e.target.value + "%"));
updateScene();

// Intro (once per visit), Quick View, drag rotation and scroll reveal
try { if (sessionStorage.getItem("seen")) $("intro").remove(); else sessionStorage.setItem("seen", "1"); } catch {}
if ($("skip")) $("skip").onclick = () => $("intro").remove();

let shown, size = "M", angle = 0, from = null;
function turn(a) {
  angle = shown.back ? a : Math.max(-35, Math.min(35, a));
  const rear = shown.back && Math.cos(angle * Math.PI / 180) < 0;
  $("qImg").src = rear ? shown.back : shown.image;
  $("qImg").style.transform = `rotateY(${rear ? angle + 180 : angle}deg)`;
}
function choice(box, list, current, pick) {
  $(box).replaceChildren(...list.map(([label, value]) => {
    const b = document.createElement("button");
    b.textContent = label; b.setAttribute("aria-pressed", value === current); b.onclick = () => pick(value);
    return b;
  }));
}
function quick(p) {
  shown = p;
  $("qName").textContent = p.name;
  $("qPrice").textContent = money(p.price);
  $("qDesc").textContent = p.desc || "";
  $("qImg").alt = p.name;
  $("qHint").textContent = p.back ? "Drag to rotate 360°" : "Drag to tilt. Front view only.";
  // Colours: products that share a "group" in products.js are colour choices
  const family = p.group ? products.filter((x) => x.group === p.group) : [p];
  choice("qColors", family.map((x) => [x.color, x.id]), p.id, (id) => quick(products.find((x) => x.id === id)));
  const sizes = () => choice("qSizes", ["S", "M", "L", "XL"].map((s) => [s, s]), size, (s) => { size = s; sizes(); });
  sizes();
  turn(0);
  if (!$("quick").open) $("quick").showModal();
}
$("qView").onpointerdown = (e) => { from = e.clientX - angle * 2; $("qView").setPointerCapture(e.pointerId); };
$("qView").onpointermove = (e) => { if (from !== null) turn((e.clientX - from) / 2); };
$("qView").onpointerup = $("qView").onpointercancel = () => (from = null);
$("qClose").onclick = () => $("quick").close();
$("qAdd").onclick = () => {
  const rect = $("qImg").getBoundingClientRect(), copy = $("qImg").cloneNode();
  copy.removeAttribute("id"); copy.style.transform = "";
  $("quick").close();
  addToBag(shown, size, { getBoundingClientRect: () => rect, cloneNode: () => copy });
};

// Open from a product card, or from the centre shirt on the rod
$("grid").addEventListener("click", (e) => { if (e.target.tagName === "IMG") quick(products.find((p) => p.name === e.target.alt)); });
[...$("stage").children].forEach((el, i) => (el.onclick = () => (i === cur ? quick(products[i]) : go(i))));

const watch = new IntersectionObserver((list) => list.forEach((x) => { if (x.isIntersecting) { x.target.classList.remove("reveal"); watch.unobserve(x.target); } }));
document.querySelectorAll("#shop, #how, .faq, #contact").forEach((s) => { s.classList.add("reveal"); watch.observe(s); });

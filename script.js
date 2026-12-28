const $ = (id) => document.getElementById(id);
const money = (n) => "Rs. " + n.toLocaleString("en-US");
const products = PRODUCTS;
let cart = [], cur = 2, startX = null;
try { cart = JSON.parse(localStorage.getItem("cart")) || []; } catch {}

function go(i) {
  const push = Math.sign(i - cur);
  cur = (i + products.length) % products.length;
  const gap = Math.min(innerWidth * 0.3, 230);
  [...$("stage").children].forEach((el, j) => {
    const d = j - cur;
    el.style.transform = `translateX(${d * gap}px) rotateY(${-Math.sign(d) * 28}deg) scale(${d ? 0.86 : 1.04})`;
    el.style.opacity = d ? Math.max(0, 0.75 - Math.abs(d) * 0.15) : 1;
    el.style.zIndex = 10 - Math.abs(d);
  });
  if (push && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    $("stage").querySelectorAll(".sway").forEach((s) => s.animate({ rotate: ["0deg", `${push * 6}deg`, `${push * -3.5}deg`, `${push * 1.5}deg`, "0deg"] }, { duration: 1600, easing: "ease-in-out" }));
  }
  $("current").textContent = products[cur].name;
}

let filter = "All";
function shop(type) {
  filter = type;
  const q = $("search").value.trim().toLowerCase();
  $("filters").replaceChildren(...["All", "T-shirts", "Shirts"].map((t) => {
    const b = document.createElement("button");
    b.textContent = t; b.setAttribute("aria-pressed", t === type); b.onclick = () => shop(t);
    return b;
  }));
  $("grid").replaceChildren(...products.filter((p) => (type === "All" || p.type === type) && p.name.toLowerCase().includes(q)).sort((a, b) => $("sort").value === "az" ? a.name.localeCompare(b.name) : a.id - b.id).map((p) => {
    const a = document.createElement("article");
    a.innerHTML = `<img src="${p.image}" alt="${p.name}"><h3>${p.name}</h3><p>${money(p.price)}</p><select aria-label="Size"><option>S</option><option selected>M</option><option>L</option><option>XL</option></select><button class="btn">Add to cart</button>`;
    a.querySelector("button").onclick = () => addToBag(p, a.querySelector("select").value, a.querySelector("img"));
    return a;
  }));
}

function save() {
  $("message").textContent = "";
  // keep only valid lines and merge the same shirt and size
  const lines = new Map();
  for (const c of Array.isArray(cart) ? cart : []) {
    if (!c || !products.some((p) => p.id === c.id) || !["S","M","L","XL"].includes(c.size)) continue;
    if (!Number.isInteger(c.qty ?? 1) || (c.qty ?? 1) < 1) continue;
    const key = c.id + c.size, qty = (lines.get(key)?.qty || 0) + (c.qty || 1);
    lines.set(key, { id: c.id, size: c.size, qty: Math.min(10, qty) });
  }
  cart = [...lines.values()];
  try { localStorage.setItem("cart", JSON.stringify(cart)); } catch {}
  const count = cart.reduce((s, c) => s + c.qty, 0);
  $("count").textContent = count;
  $("fabCount").textContent = count;
  let total = 0;
  $("items").replaceChildren(...cart.map((c) => {
    const p = products.find((x) => x.id === c.id), row = document.createElement("div");
    total += p.price * c.qty;
    row.className = "row";
    row.innerHTML = `<img src="${p.image}" alt=""><span>${p.name} (${c.size})<br>${money(p.price)} each, ${money(p.price * c.qty)}<br><button data-d="-1" aria-label="Decrease">−</button> <b>${c.qty}</b> <button data-d="1" aria-label="Increase">+</button></span><button data-d="0">Remove</button>`;
    row.querySelectorAll("button").forEach((b) => (b.onclick = () => {
      const d = Number(b.dataset.d);
      c.qty = d ? Math.min(10, Math.max(1, c.qty + d)) : 0;
      if (!c.qty) cart = cart.filter((x) => x !== c);
      save();
    }));
    return row;
  }));
  $("total").textContent = cart.length ? "Total: " + money(total) : "Your bag is empty.";
  $("form").hidden = !cart.length;
}

let bagTimer;
function addToBag(p, size, source) {
  cart.push({ id: p.id, size, qty: 1 });
  save();
  const show = (on) => document.body.classList.toggle("bagging", on);
  const finish = () => {
    $("toast").textContent = "Added to Bag!";
    $("toast").classList.add("on");
    clearTimeout(bagTimer);
    bagTimer = setTimeout(() => { show(false); $("toast").classList.remove("on"); }, 1400);
  };
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return finish();
  clearTimeout(bagTimer);
  show(true);
  const r = source.getBoundingClientRect(), fly = source.cloneNode();
  fly.className = "fly"; fly.alt = "";
  Object.assign(fly.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
  document.body.append(fly);
  const dx = innerWidth / 2 - (r.left + r.width / 2), y = r.top + r.height / 2;
  const small = Math.min(1, 110 / r.height);
  fly.animate([
    { transform: "translate(0,0) rotateY(0) scale(1)" },
    { transform: `translate(${dx}px, ${innerHeight - 370 - y}px) rotateY(180deg) scale(${small * 1.4})`, offset: 0.55 },
    { transform: `translate(${dx}px, ${innerHeight - 130 - y}px) rotateY(360deg) scale(${small})` }
  ], { duration: 1300, delay: 250, easing: "cubic-bezier(.45,.05,.3,1)", fill: "both" }).onfinish = () => {
    fly.remove();
    document.querySelectorAll(".bag").forEach((b) => b.animate({ scale: ["1", "1.08", "0.97", "1"] }, 450));
    finish();
  };
}

function shippingDetails(form) {
  const customer = Object.fromEntries(new FormData(form));
  for (const key of ["name", "phone", "address"]) customer[key] = customer[key].trim();
  if (!customer.name || !customer.address || !/^[+0-9() -]{10,20}$/.test(customer.phone) || customer.phone.replace(/\D/g,"").length < 10) {
    $("message").textContent = "Enter your name, phone number and delivery address.";
    return null;
  }
  return customer;
}

// Static hosting. The customer reviews and sends the order on WhatsApp.
$("form").onsubmit = (e) => {
  e.preventDefault();
  if (!cart.length) return;
  const customer = shippingDetails(e.target);
  if (!customer) return;
  let total = 0;
  const lines = cart.map(c => {
    const p = products.find(x => x.id === c.id);
    total += p.price * c.qty;
    return '- ' + p.name + ', size ' + c.size + ', qty ' + c.qty + ', ' + money(p.price * c.qty);
  });
  const text = ["My order:", ...lines, "Total: " + money(total), "Name: " + customer.name,
                "Phone: " + customer.phone, "Address: " + customer.address].join("\n");
  const link = document.createElement("a");
  link.href = "https://wa.me/923108347181?text=" + encodeURIComponent(text);
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = "Open WhatsApp";
  link.className = "btn";
  $("message").replaceChildren("Press Send in WhatsApp to place your order. ", link);
  link.click();
};
$("form").oninput = () => { $("message").textContent = ""; };
const openBag = () => { $("message").textContent = ""; $("cart").classList.remove("closing"); if (!$("cart").open) $("cart").showModal(); };
const closeBag = () => { $("cart").classList.add("closing"); setTimeout(() => { $("cart").close(); $("cart").classList.remove("closing"); }, 280); };
$("open").onclick = openBag;
$("fab").onclick = openBag;
$("close").onclick = closeBag;
$("cart").oncancel = (e) => { e.preventDefault(); closeBag(); };
addEventListener("storage", (e) => { if (e.key === "cart") { try { cart = JSON.parse(e.newValue) || []; } catch {} save(); } });
$("prev").onclick = () => go(cur - 1);
$("next").onclick = () => go(cur + 1);
$("stage").onpointerdown = (e) => (startX = e.clientX);
$("stage").onpointerup = (e) => { const d = e.clientX - startX; if (Math.abs(d) > 40) go(cur - Math.sign(d)); };
onresize = () => products.length && go(cur);

// Hanging display: each photo gets a metal hook on the rod
const hook = '<svg class="hook" viewBox="0 0 30 52" aria-hidden="true"><path d="M9 17C6 3 24 1 23 13C23 23 15 23 15 31V52" fill="none" stroke="url(#steel)" stroke-width="3.5" stroke-linecap="round"/></svg>';
const wood = '<svg class="wood" viewBox="0 0 150 46" aria-hidden="true"><path d="M75 3Q105 14 145 34Q147 44 135 41L75 20L15 41Q3 44 5 34Q45 14 75 3Z" fill="url(#oak)"/></svg>';
document.body.insertAdjacentHTML("beforeend", '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="steel" gradientUnits="userSpaceOnUse" x1="8" x2="24" y1="0" y2="0"><stop stop-color="#6d7176"/><stop offset=".5" stop-color="#eef0f2"/><stop offset="1" stop-color="#777b80"/></linearGradient><linearGradient id="oak" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#d9a866"/><stop offset="1" stop-color="#9a6a35"/></linearGradient></defs></svg>');
$("stage").replaceChildren(...products.map((p, i) => {
  const item = document.createElement("div"), sway = document.createElement("div"), img = new Image();
  img.src = p.image; img.alt = p.name; img.draggable = false;
  const bare = p.id === 1; // this photo has no hanger of its own
  item.className = bare ? "hung bare" : "hung";
  sway.className = "sway";
  sway.style.animationDelay = `${-i * 0.9}s`;
  sway.innerHTML = (bare ? wood : "") + hook;
  sway.append(img);
  item.append(sway);
  item.onclick = () => go(i);
  return item;
}));
$("search").oninput = () => shop(filter);
$("sort").onchange = () => shop(filter);
go(cur); shop("All"); save();

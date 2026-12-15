"use strict";
const $ = (id) => document.getElementById(id);
const FALLBACK = "fotos/sin-foto.svg";
let CFG = { whatsapp: "59174542979", moneda: "Bs" };

const slug = (id) => String(id).toLowerCase().replace(/[^a-z0-9-]/g, "-");
const wa = (texto) => `https://wa.me/${CFG.whatsapp}?text=${encodeURIComponent(texto)}`;

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

// WhatsApp no permite adjuntar fotos desde un enlace. Se envía el enlace de la página de la gorra
// (g/ID.html), que tiene la foto como vista previa en el chat.
function linkWhatsApp(g) {
  const pagina = new URL(`g/${slug(g.id)}.html`, location.href).href;
  return wa(`Hola, quiero esta gorra: ${g.nombre} (${CFG.moneda} ${g.precio})\n${pagina}`);
}

// Visor: al tocar la foto se ve completa sobre un fondo oscuro
const visor = $("visor");
function abrirVisor(g) {
  if (!visor.showModal) return window.open(g.foto, "_blank", "noopener");
  const img = $("visor-img");
  img.src = g.srcset ? g.srcset.split(", ").pop().split(" ")[0] : g.foto; // la versión más grande
  img.alt = g.nombre;
  $("visor-nombre").textContent = g.nombre;
  $("visor-precio").textContent = `${CFG.moneda} ${g.precio}`;
  const pedir = $("visor-wa");
  pedir.hidden = !!g.agotado;
  if (!g.agotado) pedir.href = linkWhatsApp(g);
  visor.showModal();
}
visor.addEventListener("click", (e) => {
  if (e.target === visor || e.target.closest("[data-cerrar]")) visor.close(); // clic en el fondo o en la X
});
visor.addEventListener("close", () => $("visor-img").removeAttribute("src"));

function tarjeta(g, i) {
  const card = el("article", "card");
  card.style.animationDelay = Math.min(i * 40, 240) + "ms";
  if (g.agotado) card.classList.add("sold");

  const ph = el("button", "ph");
  ph.type = "button";
  ph.setAttribute("aria-label", `Ver foto de ${g.nombre}`);
  ph.addEventListener("click", () => abrirVisor(g));
  const img = new Image(600, 600);
  img.alt = g.nombre;
  img.decoding = "async";
  img.loading = i < 4 ? "eager" : "lazy";
  img.onerror = () => { img.onerror = null; img.src = FALLBACK; };
  if (g.srcset) { img.srcset = g.srcset; img.sizes = "(min-width:1024px) 25vw, (min-width:700px) 33vw, 50vw"; }
  img.src = g.foto;
  ph.append(img);
  if (g.agotado) ph.append(el("span", "tag out", "Agotada"));
  else if (g.ultimas) ph.append(el("span", "tag", "Últimas unidades"));

  const info = el(g.agotado ? "div" : "a", "info");
  if (!g.agotado) { info.href = linkWhatsApp(g); info.target = "_blank"; info.rel = "noopener"; }
  info.append(el("h3", "", g.nombre));
  const row = el("div", "row");
  row.append(el("span", "price", `${CFG.moneda} ${g.precio}`));
  if (!g.agotado) row.append(el("span", "buy", "Pedir por WhatsApp"));
  info.append(row);
  card.append(ph, info);
  return card;
}

function pintar(gorras) {
  const grid = $("grid");
  if (!gorras.length) return grid.replaceChildren(el("p", "empty", "Pronto subiremos nuevas gorras."));
  const frag = document.createDocumentFragment();
  gorras.forEach((g, i) => frag.append(tarjeta(g, i)));
  grid.replaceChildren(frag);
}

async function json(url) {
  const r = await fetch(url, { cache: "no-cache" });
  if (!r.ok) throw new Error(url);
  return r.json();
}

async function cargar() {
  try { CFG = { ...CFG, ...(await json("data/config.json")) }; } catch {}
  $("wa-main").href = wa("Hola, vi su tienda de gorras y quiero más información.");
  try {
    pintar(await json("data/catalogo.json"));
  } catch {
    $("grid").replaceChildren(el("p", "empty", "No se pudo cargar el catálogo. Recarga la página en un momento."));
  }
}

// Cinta animada: se pausa cuando no está visible para ahorrar batería
const cinta = "<span>Gorras nuevas</span><span>Pide por WhatsApp</span>".repeat(6);
const marquee = $("marquee");
marquee.innerHTML = cinta + cinta;
if ("IntersectionObserver" in window) {
  new IntersectionObserver(([e]) => marquee.parentElement.classList.toggle("off", !e.isIntersecting))
    .observe(marquee.parentElement);
}
cargar();

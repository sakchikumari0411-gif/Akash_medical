async function loadComponent(selector, path) {
  const host = document.querySelector(selector);
  if (!host) return;
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Unable to load ${path}`);
  host.innerHTML = await response.text();
}

const demoMedicines = [
  { name:"Paracetamol", strength:"500 mg", form:"Tablet", availability:"In Stock", updated:"27 Dec 2026" },
  { name:"ORS", strength:"Standard sachet", form:"Sachet", availability:"In Stock", updated:"27 Dec 2026" },
  { name:"Cetirizine", strength:"10 mg", form:"Tablet", availability:"In Stock", updated:"27 Dec 2026" },
  { name:"Amoxicillin", strength:"500 mg", form:"Capsule", availability:"Low Stock", updated:"27 Dec 2026" },
  { name:"Metformin", strength:"500 mg", form:"Tablet", availability:"In Stock", updated:"27 Dec 2026" },
  { name:"Amlodipine", strength:"5 mg", form:"Tablet", availability:"Out of Stock", updated:"27 Dec 2026" }
];

function statusClass(status) {
  return status === "In Stock" ? "status-in" : status === "Low Stock" ? "status-low" : "status-out";
}

function renderStock(items) {
  const body = document.querySelector("#stock-body");
  const cards = document.querySelector("#stock-cards");
  if (body) body.innerHTML = items.map(item => `<tr><td><strong>${item.name}</strong></td><td>${item.strength}</td><td>${item.form}</td><td><span class="status-badge ${statusClass(item.availability)}">${item.availability}</span></td><td>${item.updated}</td></tr>`).join("");
  if (cards) cards.innerHTML = items.map(item => `<article class="stock-card"><strong>${item.name} · ${item.strength}</strong><div class="stock-card-row"><span>${item.form}</span><span class="status-badge ${statusClass(item.availability)}">${item.availability}</span></div><small>Updated ${item.updated}</small></article>`).join("");
}

async function loadStock() {
  let medicines = demoMedicines;
  try {
    const response = await fetch("/api/public/medicines");
    if (response.ok) {
      const data = await response.json();
      if (Array.isArray(data.medicines) && data.medicines.length) medicines = data.medicines;
    }
  } catch (_) {}
  renderStock(medicines);
  const updated = document.querySelector("#stock-updated");
  if (updated) updated.textContent = "Last updated: " + (medicines[0]?.updated || "Demo data");
  return medicines;
}

async function generateQr() {
  const preview = document.querySelector("#qr-preview");
  if (!preview) return;
  const url = window.location.origin + "/index.html";
  try {
    const response = await fetch("/api/qr?url=" + encodeURIComponent(url));
    if (response.ok) {
      const data = await response.json();
      preview.innerHTML = `<img src="${data.dataUrl}" alt="QR code for Akash Medicals website">`;
      const download = document.querySelector("#download-qr");
      if (download) download.onclick = () => {
        const link = document.createElement("a");
        link.href = data.dataUrl;
        link.download = "akash-medicals-qr.png";
        link.click();
      };
    }
  } catch (_) {}
}

document.addEventListener("DOMContentLoaded", async () => {
  await loadComponent('[data-component="header"]', "/shared/header.html");
  await loadComponent('[data-component="footer"]', "/shared/footer.html");
  const navToggle = document.querySelector("[data-nav-toggle]");
  const navMenu = document.querySelector("[data-nav-menu]");
  navToggle?.addEventListener("click", () => {
    const open = navMenu.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(open));
  });
  navMenu?.querySelectorAll("a").forEach(link => link.addEventListener("click", () => navMenu.classList.remove("open")));

  let medicines = await loadStock();
  const search = document.querySelector("#medicine-search");
  const availability = document.querySelector("#availability-filter");
  const form = document.querySelector("#form-filter");
  const filter = () => {
    const q = search?.value.trim().toLowerCase() || "";
    const a = availability?.value || "all";
    const f = form?.value || "all";
    renderStock(medicines.filter(item =>
      item.name.toLowerCase().includes(q) &&
      (a === "all" || item.availability === a) &&
      (f === "all" || item.form === f)
    ));
  };
  search?.addEventListener("input", filter);
  availability?.addEventListener("change", filter);
  form?.addEventListener("change", filter);
  generateQr();

  document.querySelectorAll(".section, .licence-card, .pharmacist-grid, .stock-table-wrap, .stock-cards, .qr-card, .map-card").forEach(element => element.classList.add("reveal"));
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll(".reveal").forEach(element => observer.observe(element));
  } else {
    document.querySelectorAll(".reveal").forEach(element => element.classList.add("visible"));
  }
});

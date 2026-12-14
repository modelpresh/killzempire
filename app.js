const menuToggle = document.getElementById("menuToggle");
const mainNav = document.getElementById("mainNav");
menuToggle?.addEventListener("click", () => {
  const open = mainNav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
});
mainNav?.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
  mainNav.classList.remove("open");
  menuToggle?.setAttribute("aria-expanded", "false");
}));

document.getElementById("year").textContent = new Date().getFullYear();

const searchForm = document.getElementById("siteSearch");
searchForm?.addEventListener("submit", event => {
  event.preventDefault();
  const term = document.getElementById("searchInput").value.trim().toLowerCase();
  const cards = [...document.querySelectorAll(".dept-card")];
  let shown = 0;
  cards.forEach(card => {
    const match = !term || (card.innerText + " " + card.dataset.search).toLowerCase().includes(term);
    card.hidden = !match;
    if (match) shown++;
  });
  document.getElementById("emptyState").hidden = shown !== 0;
  document.getElementById("searchHint").textContent = term ? `${shown} department${shown === 1 ? "" : "s"} matched. This search covers department descriptions only.` : "Showing all departments.";
  document.getElementById("departments").scrollIntoView({behavior:"smooth"});
});

document.getElementById("enquiryForm")?.addEventListener("submit", event => {
  event.preventDefault();
  document.getElementById("formNote").textContent = "Preview complete. Nothing was sent or saved because no backend is connected.";
});
document.getElementById("newsletterForm")?.addEventListener("submit", event => {
  event.preventDefault();
  document.getElementById("newsletterNote").textContent = "Thanks for testing the preview. No email address was submitted or stored.";
});

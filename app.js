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

const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();

const departmentDetails = {
  news: ["News & Updates", "Find local, national and international news, entertainment, trending stories and important updates. Published articles will appear here when the content system is connected."],
  jobs: ["Jobs & Careers", "Explore vacancies, internships, graduate programmes, remote opportunities and practical career resources. Listings will be connected in a later development stage."],
  scholarships: ["Scholarships & Fellowships", "Browse scholarship and fellowship announcements, eligibility requirements, benefits, deadlines and official application links. KILLZEMPIRE shares information; it does not award scholarships."],
  tv: ["KillzEmpire TV", "A community video-sharing feed where members and authorised creators can publish videos, add captions, follow creators, and interact through likes and comments. Video hosting, accounts and moderation are not connected yet."],
  business: ["Business & Finance", "Explore entrepreneurship, business opportunities, financial information, practical resources and business growth insights."],
  marketplace: ["Marketplace", "Discover products and services, explore vendor listings and connect with sellers. Vendor accounts, product listings and transactions are planned for a later stage."],
  email: ["Customer Support – Email", "Use email correspondence for enquiries, complaints, feedback and issues that need a written response. The official support email address will be added when configured."],
  chat: ["Online Support – Live Chat", "Get real-time assistance from a support representative when one is available. Live chat will be connected after the support platform and agent workflow are configured."],
  connect: ["KillzEmpire Connect", "A broader professional and community network for member profiles, text and image posts, discussions, following, connections and private messaging. Member accounts and the backend are not connected yet."]
};
document.querySelectorAll(".dept-card").forEach(card => {
  card.addEventListener("click", () => {
    const item = departmentDetails[card.dataset.department];
    if (!item) return;
    const panel = document.getElementById("detailPanel");
    panel.innerHTML = `<span class="eyebrow blue">DEPARTMENT INFORMATION</span><h2>${item[0]}</h2><p>${item[1]}</p>`;
  });
});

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
  document.getElementById("searchHint").textContent = term ? `${shown} department${shown === 1 ? "" : "s"} matched.` : "Showing all departments.";
  document.getElementById("departments").scrollIntoView({behavior:"smooth"});
});


// KILLZEMPIRE: verify the public Supabase database connection.
(async function connectKillzEmpireDatabase() {
  const status = document.getElementById("backendStatus");
  try {
    if (!window.supabase || !window.KILLZEMPIRE_SUPABASE_URL || !window.KILLZEMPIRE_SUPABASE_PUBLISHABLE_KEY) {
      throw new Error("Supabase client or public configuration did not load.");
    }
    const client = window.supabase.createClient(
      window.KILLZEMPIRE_SUPABASE_URL,
      window.KILLZEMPIRE_SUPABASE_PUBLISHABLE_KEY
    );
    const { data, error } = await client
      .from("departments")
      .select("name, slug, description, sort_order")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });
    if (error) throw error;
    if (!Array.isArray(data) || data.length !== 9) {
      throw new Error("The database responded, but the expected nine active departments were not returned.");
    }
    if (status) status.textContent = "Database connected · 9 departments loaded";
    document.documentElement.dataset.databaseConnection = "connected";
  } catch (error) {
    console.error("KILLZEMPIRE database connection:", error);
    if (status) status.textContent = "Database connection not confirmed — retry after checking internet";
    document.documentElement.dataset.databaseConnection = "not-confirmed";
  }
})();

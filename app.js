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


// KILLZEMPIRE: initialize the public Supabase client and member authentication.
(function initializeKillzEmpire() {
  const message = document.getElementById("authMessage");
  const signupForm = document.getElementById("signupForm");
  const loginForm = document.getElementById("loginForm");
  const signedInPanel = document.getElementById("memberSignedIn");
  const welcome = document.getElementById("memberWelcome");
  const signupTab = document.getElementById("showSignup");
  const loginTab = document.getElementById("showLogin");
  const signOutButton = document.getElementById("signOutButton");
  const dashboard = document.getElementById("memberDashboard");
  const dashboardName = document.getElementById("dashboardName");
  const dashboardAvatar = document.getElementById("dashboardAvatar");
  const composerAvatar = document.getElementById("composerAvatar");
  const dashboardSignOut = document.getElementById("dashboardSignOut");
  const adminDashboard = document.getElementById("adminDashboard");
  const adminMemberList = document.getElementById("adminMemberList");
  const announcementForm = document.getElementById("announcementForm");
  const adminMessage = document.getElementById("adminMessage");
  const announcementList = document.getElementById("announcementList");
  const memberAnnouncements = document.getElementById("memberAnnouncements");
  let authClient = null;
  let currentUserId = null;

  function setMessage(text, isError = false) {
    if (!message) return;
    message.textContent = text;
    message.classList.toggle("error", isError);
  }
  function showTab(mode) {
    const signup = mode === "signup";
    if (signupForm) signupForm.hidden = !signup;
    if (loginForm) loginForm.hidden = signup;
    signupTab?.classList.toggle("active", signup);
    loginTab?.classList.toggle("active", !signup);
    signupTab?.setAttribute("aria-pressed", String(signup));
    loginTab?.setAttribute("aria-pressed", String(!signup));
    setMessage(signup ? "Create an account with your email address." : "Sign in with your registered email and password.");
  }
  function setAdminMessage(text, isError = false) {
    if (!adminMessage) return;
    adminMessage.textContent = text;
    adminMessage.classList.toggle("error", isError);
  }

  async function loadMemberAnnouncements() {
    if (!authClient || !announcementList) return;
    const { data, error } = await authClient.from("platform_announcements")
      .select("id,title,body,created_at").eq("is_published", true)
      .order("created_at", { ascending: false }).limit(10);
    if (error) { announcementList.textContent = "Announcements are not available yet."; return; }
    announcementList.replaceChildren();
    if (!data?.length) { announcementList.textContent = "No announcements yet."; return; }
    data.forEach(item => {
      const article = document.createElement("article"); article.className = "announcement-item";
      const title = document.createElement("h4"); title.textContent = item.title;
      const body = document.createElement("p"); body.textContent = item.body;
      const date = document.createElement("small"); date.textContent = new Date(item.created_at).toLocaleDateString();
      article.append(title, body, date); announcementList.append(article);
    });
    if (memberAnnouncements) memberAnnouncements.hidden = false;
  }

  async function loadAdminDashboard() {
    if (!authClient || !currentUserId || !adminDashboard) return;
    const { data: role, error } = await authClient.from("admin_roles")
      .select("role").eq("user_id", currentUserId).maybeSingle();
    const allowed = !error && Boolean(role && ["admin", "moderator"].includes(role.role));
    adminDashboard.hidden = !allowed;
    if (!allowed) return;

    const { data: profiles, error: profileError } = await authClient.from("profiles")
      .select("id,display_name,avatar_url,bio,created_at").order("created_at", { ascending: false }).limit(100);
    if (adminMemberList) {
      adminMemberList.replaceChildren();
      if (profileError) adminMemberList.textContent = "Member records could not be loaded. Check the admin SQL setup and profile permissions.";
      else if (!profiles?.length) adminMemberList.textContent = "No member profiles have been created yet.";
      else profiles.forEach(profile => {
        const row = document.createElement("div"); row.className = "admin-member-row";
        const name = document.createElement("strong"); name.textContent = profile.display_name || "KILLZEMPIRE member";
        const date = document.createElement("small"); date.textContent = profile.created_at ? new Date(profile.created_at).toLocaleDateString() : "Date unavailable";
        row.append(name, date); adminMemberList.append(row);
      });
    }
    await loadMemberAnnouncements();
  }

  function renderSession(session) {
    const user = session?.user;
    currentUserId = user?.id || null;
    const isSignedIn = Boolean(user);
    if (isSignedIn) {
      if (signupForm) signupForm.hidden = true;
      if (loginForm) loginForm.hidden = true;
    }
    if (dashboard) dashboard.hidden = !isSignedIn;
    if (signedInPanel) signedInPanel.hidden = !isSignedIn;
    if (signupTab) signupTab.disabled = isSignedIn;
    if (loginTab) loginTab.disabled = isSignedIn;
    const displayName = user?.user_metadata?.full_name || user?.email || "KILLZEMPIRE member";
    if (welcome && user) welcome.textContent = `You are signed in as ${displayName}.`;
    if (dashboardName && user) dashboardName.textContent = displayName;
    const initial = displayName.trim().charAt(0).toUpperCase() || "K";
    if (dashboardAvatar) dashboardAvatar.textContent = initial;
    if (composerAvatar) composerAvatar.textContent = initial;
    if (isSignedIn) {
      setMessage("You are securely signed in. Your member dashboard is ready; community tools are being added in stages.");
      dashboard?.scrollIntoView({ behavior: "smooth", block: "start" });
      loadMemberAnnouncements();
      loadAdminDashboard();
    } else {
      if (adminDashboard) adminDashboard.hidden = true;
      if (memberAnnouncements) memberAnnouncements.hidden = true;
    }
  }

  signupTab?.addEventListener("click", () => showTab("signup"));
  loginTab?.addEventListener("click", () => showTab("login"));

  try {
    if (!window.supabase?.createClient || !window.KILLZEMPIRE_SUPABASE_URL || !window.KILLZEMPIRE_SUPABASE_PUBLISHABLE_KEY) {
      throw new Error("The account service could not load. Please refresh and try again.");
    }
    authClient = window.supabase.createClient(
      window.KILLZEMPIRE_SUPABASE_URL,
      window.KILLZEMPIRE_SUPABASE_PUBLISHABLE_KEY,
      { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }
    );
    // Quiet read-only connectivity check: no database diagnostics are shown to visitors.
    authClient.from("departments").select("slug").eq("is_active", true).then(({ error }) => {
      if (error) console.warn("KILLZEMPIRE content connection check needs attention.");
    });
    authClient.auth.getSession().then(({ data, error }) => {
      if (error) console.warn("Could not retrieve the current member session.");
      renderSession(data?.session || null);
    });
    authClient.auth.onAuthStateChange((_event, session) => renderSession(session));
  } catch (error) {
    console.error("KILLZEMPIRE account initialization:", error);
    setMessage("Member accounts are temporarily unavailable. Please try again later.", true);
  }

  signupForm?.addEventListener("submit", async event => {
    event.preventDefault();
    if (!authClient) return setMessage("Member accounts are temporarily unavailable. Please try again later.", true);
    const fullName = document.getElementById("signupName").value.trim();
    const email = document.getElementById("signupEmail").value.trim();
    const password = document.getElementById("signupPassword").value;
    if (fullName.length < 2) return setMessage("Please enter your full name.", true);
    const submit = signupForm.querySelector('button[type="submit"]');
    submit.disabled = true;
    setMessage("Creating your account…");
    try {
      const { data, error } = await authClient.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: window.location.origin
        }
      });
      if (error) throw error;
      if (data.session) {
        setMessage("Your account has been created and you are signed in.");
      } else {
        setMessage("Account request received. Check your email for the confirmation link before signing in.");
      }
      signupForm.reset();
    } catch (error) {
      setMessage(error.message || "We could not create your account. Please try again.", true);
    } finally {
      submit.disabled = false;
    }
  });

  loginForm?.addEventListener("submit", async event => {
    event.preventDefault();
    if (!authClient) return setMessage("Member accounts are temporarily unavailable. Please try again later.", true);
    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;
    const submit = loginForm.querySelector('button[type="submit"]');
    submit.disabled = true;
    setMessage("Signing you in…");
    try {
      const { error } = await authClient.auth.signInWithPassword({ email, password });
      if (error) throw error;
      loginForm.reset();
    } catch (error) {
      setMessage(error.message || "We could not sign you in. Check your details and try again.", true);
    } finally {
      submit.disabled = false;
    }
  });

  announcementForm?.addEventListener("submit", async event => {
    event.preventDefault();
    if (!authClient || !currentUserId) return setAdminMessage("Please sign in again.", true);
    const title = document.getElementById("announcementTitle").value.trim();
    const body = document.getElementById("announcementBody").value.trim();
    const isPublished = document.getElementById("announcementPublish").checked;
    const submit = announcementForm.querySelector('button[type="submit"]');
    submit.disabled = true; setAdminMessage("Saving announcement…");
    const { error } = await authClient.from("platform_announcements").insert({
      title, body, is_published: isPublished, created_by: currentUserId
    });
    submit.disabled = false;
    if (error) return setAdminMessage(error.message || "Announcement could not be saved.", true);
    announcementForm.reset(); setAdminMessage("Announcement saved.");
    if (isPublished) await loadMemberAnnouncements();
  });

  async function signOutMember(button) {
    if (!authClient) return;
    if (button) button.disabled = true;
    const { error } = await authClient.auth.signOut();
    if (button) button.disabled = false;
    if (error) setMessage(error.message || "Sign out did not complete. Please try again.", true);
    else {
      showTab("signup");
      setMessage("You have signed out.");
      document.getElementById("memberAccess")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }
  signOutButton?.addEventListener("click", () => signOutMember(signOutButton));
  dashboardSignOut?.addEventListener("click", () => signOutMember(dashboardSignOut));
})();

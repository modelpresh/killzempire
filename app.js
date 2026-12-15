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
  tv: ["KILLZEMPIRE Media", "Discover creator-owned or authorised music, podcasts, interviews, speeches, recordings and images. Audio streaming, downloads and image sharing require secure media storage and copyright safeguards. Video sharing is not part of KILLZEMPIRE Media."],
  business: ["Business & Finance", "Explore entrepreneurship, business opportunities, financial information, practical resources and business growth insights."],
  marketplace: ["Marketplace", "Discover products and services, explore vendor listings and connect with sellers. Vendor accounts, product listings and transactions are planned for a later stage."],
  email: ["Customer Support – Email", "Use email correspondence for enquiries, complaints, feedback and issues that need a written response. The official support email address will be added when configured."],
  chat: ["Online Support – Live Chat", "Get real-time assistance from a support representative when one is available. Live chat will be connected after the support platform and agent workflow are configured."],
  connect: ["KillzEmpire Connect", "A broader professional and community network for member profiles, text and image posts, discussions, following, connections and private messaging."]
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
  let pendingVerificationEmail = "";
  let resendTimer = null;
  const verificationModal = document.getElementById("verificationModal");
  const verificationEmail = document.getElementById("verificationEmail");
  const verificationForm = document.getElementById("verificationForm");
  const verificationMessage = document.getElementById("verificationMessage");
  const resendButton = document.getElementById("resendVerification");
  const resendCountdown = document.getElementById("resendCountdown");
  const verificationCode = document.getElementById("verificationCode");

  function startResendCountdown(seconds = 45) {
    let remaining = seconds;
    if (resendButton) resendButton.disabled = true;
    if (resendCountdown) resendCountdown.textContent = `You can request another code in ${remaining}s.`;
    if (resendTimer) clearInterval(resendTimer);
    resendTimer = setInterval(() => {
      remaining -= 1;
      if (resendCountdown) resendCountdown.textContent = remaining > 0 ? `You can request another code in ${remaining}s.` : "You can request a new code.";
      if (remaining <= 0) { clearInterval(resendTimer); resendTimer = null; if (resendButton) resendButton.disabled = false; }
    }, 1000);
  }
  function openVerification(email) {
    pendingVerificationEmail = email;
    if (verificationEmail) verificationEmail.textContent = email;
    if (verificationMessage) { verificationMessage.textContent = "Enter the six-digit code from your email."; verificationMessage.classList.remove("error"); }
    if (verificationModal) verificationModal.hidden = false;
    if (verificationCode) { verificationCode.value = ""; setTimeout(() => verificationCode.focus(), 50); }
    startResendCountdown();
  }
  function closeVerification() { if (verificationModal) verificationModal.hidden = true; }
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
    setMessage(signup ? "Create your KILLZEMPIRE account." : "Welcome back. Sign in to continue.");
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
        const name = document.createElement("strong"); name.textContent = profile.display_name || "Name not yet set";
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
    document.body.classList.toggle("member-mode", isSignedIn);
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

      loadMemberAnnouncements();
      loadAdminDashboard();
      loadCommunityFeed(); loadMarketplace(); loadMemberDirectory(); loadFriendRequests();
    } else {
      if (adminDashboard) adminDashboard.hidden = true;
      if (memberAnnouncements) memberAnnouncements.hidden = true;
    }
  }

  signupTab?.addEventListener("click", () => showTab("signup"));
  loginTab?.addEventListener("click", () => showTab("login"));
  document.querySelectorAll("[data-auth-switch]").forEach(button => button.addEventListener("click", () => showTab(button.dataset.authSwitch)));
  document.getElementById("closeVerification")?.addEventListener("click", closeVerification);
  verificationModal?.addEventListener("click", event => { if (event.target === verificationModal) closeVerification(); });
  verificationForm?.addEventListener("submit", async event => {
    event.preventDefault();
    const token = verificationCode?.value.trim() || "";
    if (!/^\d{6}$/.test(token)) { verificationMessage.textContent = "Enter the six-digit code from your email."; verificationMessage.classList.add("error"); return; }
    const submit = verificationForm.querySelector('button[type="submit"]'); submit.disabled = true;
    verificationMessage.textContent = "Verifying your email…"; verificationMessage.classList.remove("error");
    const { data, error } = await authClient.auth.verifyOtp({ email: pendingVerificationEmail, token, type: "signup" });
    submit.disabled = false;
    if (error) { verificationMessage.textContent = error.message || "That code could not be verified. Check it and try again."; verificationMessage.classList.add("error"); return; }
    if (data?.session) { closeVerification(); renderSession(data.session); }
    else { verificationMessage.textContent = "Email verified. You can now sign in."; }
  });
  resendButton?.addEventListener("click", async () => {
    if (!pendingVerificationEmail) return;
    resendButton.disabled = true; verificationMessage.textContent = "Requesting a new code…";
    const { error } = await authClient.auth.resend({ type: "signup", email: pendingVerificationEmail });
    if (error) { verificationMessage.textContent = error.message || "A new code could not be sent."; verificationMessage.classList.add("error"); resendButton.disabled = false; return; }
    verificationMessage.textContent = "A new code has been sent. Check your inbox."; verificationMessage.classList.remove("error"); startResendCountdown();
  });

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
        openVerification(email);
        setMessage("We sent a verification code. Check your inbox.");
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

  // Member content modules. Each table is protected by RLS in platform-setup.sql.
  const $ = id => document.getElementById(id);
  const safeText = (tag, text, className) => { const node = document.createElement(tag); node.textContent = text || ""; if (className) node.className = className; return node; };
  async function loadCommunityFeed() {
    const target = $("communityFeed");
    if (!authClient || !target || !currentUserId) return false;
    target.replaceChildren(safeText("p", "Loading posts…", "muted"));
    try {
      const { data, error } = await authClient
        .from("community_posts")
        .select("id,author_id,content,created_at")
        .order("created_at", { ascending: false })
        .limit(40);
      target.replaceChildren();
      if (error) {
        console.error("KILLZEMPIRE community feed query failed:", error);
        target.append(safeText("p", `Posts could not be loaded: ${error.message || "Database request failed."}`, "muted"));
        return false;
      }
      if (!data?.length) {
        target.append(safeText("p", "No posts yet. Be the first to share an update.", "muted"));
        return true;
      }
      data.forEach(post => {
        const card = safeText("article", "", "content-card");
        const body = safeText("p", post.content);
        const meta = safeText("small", new Date(post.created_at).toLocaleString(), "muted");
        card.append(body, meta);
        target.append(card);
      });
      return true;
    } catch (error) {
      console.error("KILLZEMPIRE community feed unexpected error:", error);
      target.replaceChildren(safeText("p", "The posts feed could not be loaded. Please refresh and try again.", "muted"));
      return false;
    }
  }
  async function loadMarketplace() {
    if(!authClient||!( $("marketplaceFeed")))return; const {data,error}=await authClient.from("marketplace_listings").select("id,title,description,price_text,created_at").eq("status","active").order("created_at",{ascending:false}).limit(40);const target=$("marketplaceFeed");target.replaceChildren();
    if(error){target.append(safeText("p","Marketplace is not available until the platform setup SQL is run.","muted"));return;}if(!data?.length){target.append(safeText("p","No active listings yet.","muted"));return;}data.forEach(item=>{const card=safeText("article","","content-card");card.append(safeText("h4",item.title),safeText("p",item.description));if(item.price_text)card.append(safeText("strong",item.price_text));card.append(safeText("small",new Date(item.created_at).toLocaleDateString(),"muted"));target.append(card);});
  }
  async function loadMemberDirectory() {
    if (!authClient || !$ ("memberDirectory") || !currentUserId) return;
    const target = $("memberDirectory");
    target.replaceChildren(safeText("p", "Loading members…", "muted"));
    const [{ data, error }, { data: follows }, { data: requests }] = await Promise.all([
      authClient.from("profiles").select("id,display_name,bio,avatar_url").neq("id", currentUserId).order("display_name", { ascending: true }).limit(40),
      authClient.from("member_follows").select("followed_id").eq("follower_id", currentUserId),
      authClient.from("friend_requests").select("id,sender_id,receiver_id,status").or(`sender_id.eq.${currentUserId},receiver_id.eq.${currentUserId}`)
    ]);
    target.replaceChildren();
    if (error) { target.append(safeText("p", "Member directory is unavailable. Check profile read policies.", "muted")); return; }
    if (!data?.length) { target.append(safeText("p", "No other member profiles to show yet.", "muted")); return; }
    const followed = new Set((follows || []).map(x => x.followed_id));
    const requestByMember = new Map();
    (requests || []).forEach(r => requestByMember.set(r.sender_id === currentUserId ? r.receiver_id : r.sender_id, r));
    data.forEach(profile => {
      const row = safeText("div", "", "directory-row");
      const name = document.createElement("button"); name.type = "button"; name.className = "member-name-link";
      name.textContent = profile.display_name || "Member profile";
      name.addEventListener("click", () => showMemberProfile(profile));
      const bio = safeText("small", profile.bio || "KILLZEMPIRE member");
      const actions = safeText("div", "", "directory-actions");
      const follow = safeText("button", followed.has(profile.id) ? "Following" : "Follow", "mini-action");
      follow.type = "button"; follow.disabled = followed.has(profile.id);
      follow.addEventListener("click", async () => {
        follow.disabled = true; follow.textContent = "Following…";
        const { error: followError } = await authClient.from("member_follows").insert({ follower_id: currentUserId, followed_id: profile.id });
        if (followError && followError.code !== "23505") { follow.disabled = false; follow.textContent = "Follow"; alert(`Could not follow this member: ${followError.message}`); return; }
        follow.textContent = "Following";
      });
      const req = requestByMember.get(profile.id);
      const friend = safeText("button", !req ? "Add friend" : req.status === "pending" ? (req.sender_id === currentUserId ? "Request sent" : "Respond to request") : req.status === "accepted" ? "Friends" : "Add friend", "mini-action");
      friend.type = "button";
      if (req?.status === "accepted" || (req?.status === "pending" && req.sender_id === currentUserId)) friend.disabled = true;
      friend.addEventListener("click", async () => {
        if (req?.status === "pending" && req.receiver_id === currentUserId) { await loadFriendRequests(); return; }
        friend.disabled = true; friend.textContent = "Sending…";
        const { error: requestError } = await authClient.from("friend_requests").insert({ sender_id: currentUserId, receiver_id: profile.id, status: "pending" });
        if (requestError) { friend.disabled = false; friend.textContent = "Add friend"; alert(requestError.code === "23505" ? "A request already exists between you." : `Could not send request: ${requestError.message}`); return; }
        friend.textContent = "Request sent";
      });
      actions.append(follow, friend); row.append(name, bio, actions); target.append(row);
    });
  }
  function showMemberProfile(profile) {
    const panel = $("memberProfilePreview"); if (!panel) return;
    panel.replaceChildren();
    panel.append(safeText("h4", profile.display_name || "Member profile"));
    panel.append(safeText("p", profile.bio || "This member has not added a bio yet.", "muted"));
    const counts = safeText("p", "Loading connection counts…", "muted"); panel.append(counts);
    Promise.all([
      authClient.from("member_follows").select("follower_id", { count: "exact", head: true }).eq("followed_id", profile.id),
      authClient.from("member_follows").select("followed_id", { count: "exact", head: true }).eq("follower_id", profile.id)
    ]).then(([followers, following]) => { counts.textContent = `${followers.count ?? 0} followers · ${following.count ?? 0} following`; });
  }
  async function loadFriendRequests() {
    const target = $("friendRequests"); if (!authClient || !target || !currentUserId) return;
    const { data, error } = await authClient.from("friend_requests").select("id,sender_id,receiver_id,status,created_at").eq("receiver_id", currentUserId).eq("status", "pending").order("created_at", { ascending: false });
    target.replaceChildren();
    if (error) { target.append(safeText("p", "Friend requests are unavailable.", "muted")); return; }
    if (!data?.length) { target.append(safeText("p", "No pending friend requests.", "muted")); return; }
    const ids = [...new Set(data.map(x => x.sender_id))];
    const { data: profiles } = await authClient.from("profiles").select("id,display_name").in("id", ids);
    const names = new Map((profiles || []).map(x => [x.id, x.display_name || "Member"]));
    data.forEach(request => {
      const row = safeText("div", "", "directory-row"); row.append(safeText("strong", names.get(request.sender_id) || "Member"));
      const actions = safeText("div", "", "directory-actions");
      [ ["Accept", "accepted"], ["Decline", "declined"] ].forEach(([label, status]) => {
        const button = safeText("button", label, "mini-action"); button.type = "button";
        button.addEventListener("click", async () => {
          button.disabled = true;
          const { error: updateError } = await authClient.from("friend_requests").update({ status, updated_at: new Date().toISOString() }).eq("id", request.id);
          if (updateError) { button.disabled = false; alert(`Could not update request: ${updateError.message}`); return; }
          await loadFriendRequests(); await loadMemberDirectory();
        }); actions.append(button);
      }); row.append(actions); target.append(row);
    });
  }
  $("refreshCommunityFeed")?.addEventListener("click", async event => {
    const button = event.currentTarget; button.disabled = true; button.textContent = "Refreshing…";
    await loadCommunityFeed(); button.disabled = false; button.textContent = "↻ Refresh feed";
  });
  $("postForm")?.addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const content = $("postContent")?.value.trim() || "";
    const status = $("postMessage");
    const button = form.querySelector('button[type="submit"]');
    if (!authClient || !currentUserId) {
      if (status) status.textContent = "Please sign in before publishing a post.";
      return;
    }
    if (!content) {
      if (status) status.textContent = "Write something before publishing.";
      return;
    }
    if (button) button.disabled = true;
    if (status) status.textContent = "Publishing your post…";
    try {
      const { error } = await authClient.from("community_posts").insert({
        author_id: currentUserId,
        content
      });
      if (error) {
        console.error("KILLZEMPIRE post insert failed:", error);
        if (status) status.textContent = `Post was not published: ${error.message || "Database request failed."}`;
        return;
      }
      form.reset();
      const loaded = await loadCommunityFeed();
      if (status) status.textContent = loaded
        ? "Your post was saved and is now displayed in the feed."
        : "Your post was saved, but the feed could not refresh. Refresh the page; if it remains missing, contact support.";
    } catch (error) {
      console.error("KILLZEMPIRE post publishing unexpected error:", error);
      if (status) status.textContent = "An unexpected error prevented publishing. Please try again.";
    } finally {
      if (button) button.disabled = false;
    }
  });
  $("listingForm")?.addEventListener("submit",async e=>{e.preventDefault();const payload={seller_id:currentUserId,title:$("listingTitle").value.trim(),price_text:$("listingPrice").value.trim(),description:$("listingDescription").value.trim()};const button=e.currentTarget.querySelector("button");button.disabled=true;const {error}=await authClient.from("marketplace_listings").insert(payload);button.disabled=false;$("listingMessage").textContent=error?"Listing could not be published. Check the platform SQL setup.":"Your listing is now published.";if(!error){e.currentTarget.reset();loadMarketplace();}});
  $("supportForm")?.addEventListener("submit",async e=>{e.preventDefault();const payload={user_id:currentUserId,subject:$("supportSubject").value.trim(),message:$("supportBody").value.trim()};const button=e.currentTarget.querySelector("button");button.disabled=true;const {error}=await authClient.from("support_requests").insert(payload);button.disabled=false;$("supportMessage").textContent=error?"Your support request could not be sent. Please try again later.":"Your support request has been submitted.";if(!error)e.currentTarget.reset();});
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

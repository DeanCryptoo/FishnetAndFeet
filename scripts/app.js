(function () {
  const data = window.FNF_DATA || { demoUsers: [], creators: [] };

  const KEYS = {
    session: "fnf-session",
    memberships: "fnf-memberships",
    unlocks: "fnf-unlocks",
    requests: "fnf-requests",
    applications: "fnf-applications",
    fanChats: "fnf-fan-chats",
    creatorInbox: "fnf-creator-inbox"
  };

  let activePayment = null;

  function readStore(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) : fallback;
    } catch (error) {
      return fallback;
    }
  }

  function writeStore(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function getSession() {
    return readStore(KEYS.session, null);
  }

  function setSession(user) {
    writeStore(KEYS.session, user);
  }

  function clearSession() {
    localStorage.removeItem(KEYS.session);
  }

  function getMemberships() {
    return readStore(KEYS.memberships, []);
  }

  function getUnlocks() {
    return readStore(KEYS.unlocks, []);
  }

  function getRequests() {
    return readStore(KEYS.requests, []);
  }

  function getApplications() {
    return readStore(KEYS.applications, []);
  }

  function getFanChats() {
    return readStore(KEYS.fanChats, {});
  }

  function getCreatorInbox() {
    return readStore(KEYS.creatorInbox, {});
  }

  function saveMembership(creatorId) {
    const current = getMemberships();
    if (!current.includes(creatorId)) {
      current.push(creatorId);
      writeStore(KEYS.memberships, current);
    }
  }

  function saveUnlock(unlockId) {
    const current = getUnlocks();
    if (!current.includes(unlockId)) {
      current.push(unlockId);
      writeStore(KEYS.unlocks, current);
    }
  }

  function addRequest(payload) {
    const current = getRequests();
    current.unshift(payload);
    writeStore(KEYS.requests, current);
  }

  function addApplication(payload) {
    const current = getApplications();
    current.unshift(payload);
    writeStore(KEYS.applications, current);
  }

  function isSubscribed(creatorId) {
    return getMemberships().includes(creatorId);
  }

  function isUnlocked(postId) {
    return getUnlocks().includes(postId);
  }

  function findCreator(creatorId) {
    return data.creators.find(function (creator) {
      return creator.id === creatorId;
    }) || data.creators[0];
  }

  function currentTime() {
    return new Date().toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function currentDateString() {
    return new Date().toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  }

  function ensureDefaults() {
    if (!localStorage.getItem(KEYS.memberships)) {
      writeStore(KEYS.memberships, []);
    }

    if (!localStorage.getItem(KEYS.unlocks)) {
      writeStore(KEYS.unlocks, []);
    }

    if (!localStorage.getItem(KEYS.requests)) {
      writeStore(KEYS.requests, []);
    }

    if (!localStorage.getItem(KEYS.applications)) {
      writeStore(KEYS.applications, []);
    }

    if (!localStorage.getItem(KEYS.fanChats)) {
      const seededFanChats = data.creators.reduce(function (accumulator, creator) {
        accumulator[creator.id] = creator.fanChatSeed || [];
        return accumulator;
      }, {});
      writeStore(KEYS.fanChats, seededFanChats);
    }

    if (!localStorage.getItem(KEYS.creatorInbox)) {
      const seededCreatorInbox = data.creators.reduce(function (accumulator, creator) {
        accumulator[creator.id] = creator.creatorInbox || [];
        return accumulator;
      }, {});
      writeStore(KEYS.creatorInbox, seededCreatorInbox);
    }
  }

  function showToast(message) {
    const container = document.querySelector("[data-toast-stack]");
    if (!container) {
      return;
    }

    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    container.appendChild(toast);

    window.setTimeout(function () {
      toast.remove();
    }, 3200);
  }

  function escapeText(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function updateSharedUi() {
    const session = getSession();
    const sessionPill = document.querySelector("[data-session-pill]");
    const loginLink = document.querySelector("[data-login-link]");
    const logoutButton = document.querySelector("[data-logout-button]");
    const yearNode = document.querySelector("[data-current-year]");

    if (sessionPill) {
      sessionPill.textContent = session
        ? session.role === "creator"
          ? "Creator session: " + session.name
          : "Fan session: " + session.name
        : "Prototype mode";
    }

    if (loginLink) {
      loginLink.classList.toggle("is-hidden", Boolean(session));
      loginLink.textContent = session ? "Logged in" : "Log in";
    }

    if (logoutButton) {
      logoutButton.classList.toggle("is-hidden", !session);
      logoutButton.onclick = function () {
        clearSession();
        showToast("Logged out.");
        window.setTimeout(function () {
          window.location.href = "index.html";
        }, 250);
      };
    }

    if (yearNode) {
      yearNode.textContent = currentDateString();
    }
  }

  function initMobileMenu() {
    const toggle = document.querySelector("[data-menu-toggle]");
    const panel = document.querySelector("[data-header-panel]");
    if (!toggle || !panel) {
      return;
    }

    function syncMenu(isOpen) {
      panel.classList.toggle("is-open", isOpen);
      toggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
      toggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
    }

    function closeMenu() {
      syncMenu(false);
    }

    toggle.onclick = function () {
      const nextState = toggle.getAttribute("aria-expanded") !== "true";
      syncMenu(nextState);
    };

    panel.onclick = function (event) {
      if (event.target.closest("a, [data-logout-button]")) {
        closeMenu();
      }
    };

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        closeMenu();
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 720) {
        closeMenu();
      }
    });
  }

  function requireFanSession(creatorId) {
    const session = getSession();
    if (!session) {
      const target = creatorId ? "creator.html?id=" + encodeURIComponent(creatorId) : "dashboard.html";
      window.location.href = "login.html?next=" + encodeURIComponent(target);
      return false;
    }

    if (session.role !== "fan") {
      showToast("Switch to the demo fan account to subscribe or unlock foot content.");
      return false;
    }

    return true;
  }

  function renderCreatorCard(creator) {
    return [
      '<article class="creator-card">',
      '  <img class="creator-card-cover" src="' + escapeText(creator.cover) + '" alt="' + escapeText(creator.name) + ' cover">',
      '  <div class="creator-card-body">',
      '    <div class="creator-card-header">',
      '      <img class="creator-avatar" src="' + escapeText(creator.avatar) + '" alt="' + escapeText(creator.name) + ' avatar">',
      "      <div>",
      "        <h3>" + escapeText(creator.name) + "</h3>",
      "        <p>" + escapeText(creator.handle) + " . " + escapeText(creator.responseTime) + "</p>",
      "      </div>",
      "    </div>",
      "    <p>" + escapeText(creator.bio) + "</p>",
      '    <div class="creator-chip-list">' + creator.medals.map(function (medal) {
        return '<span class="medal">' + escapeText(medal) + "</span>";
      }).join("") + "</div>",
      '    <div class="info-row">',
      '      <span class="feed-card-price">EUR ' + creator.membershipPrice + "/month</span>",
      '      <a class="button button-small" href="creator.html?id=' + escapeText(creator.id) + '">Open profile</a>',
      "    </div>",
      "  </div>",
      "</article>"
    ].join("");
  }

  function renderLeaderboardRow(creator, index) {
    return [
      '<article class="leaderboard-row">',
      '  <span class="leaderboard-rank">#' + (index + 1) + "</span>",
      "  <div>",
      "    <strong>" + escapeText(creator.name) + "</strong>",
      "    <p>" + creator.subscribers + " members . " + escapeText(creator.weeklyDrops) + "</p>",
      "  </div>",
      '  <span class="medal">' + escapeText(creator.medals[0]) + "</span>",
      "</article>"
    ].join("");
  }

  function mountDiscoverGrid() {
    const searchInput = document.querySelector("[data-discover-search]");
    const grid = document.querySelector("[data-discover-grid]");
    if (!grid) {
      return;
    }

    function paint() {
      const query = searchInput ? searchInput.value.trim().toLowerCase() : "";
      const filtered = data.creators.filter(function (creator) {
        const haystack = [
          creator.name,
          creator.handle,
          creator.bio,
          creator.tags.join(" ")
        ].join(" ").toLowerCase();
        return haystack.includes(query);
      });

      if (!filtered.length) {
        grid.innerHTML = '<div class="empty-state"><div><strong>No creators match this search.</strong><p>Try another name or handle.</p></div></div>';
        return;
      }

      grid.innerHTML = filtered.map(renderCreatorCard).join("");
    }

    if (searchInput) {
      searchInput.oninput = paint;
    }

    paint();
  }

  function renderHome() {
    mountDiscoverGrid();
  }

  function renderLogin() {
    const demoGrid = document.querySelector("[data-demo-grid]");
    const loginForm = document.querySelector("[data-login-form]");
    if (demoGrid) {
      demoGrid.innerHTML = data.demoUsers.map(function (user) {
        return [
          '<article class="demo-card">',
          "  <strong>" + escapeText(user.name) + "</strong>",
          "  <p>" + escapeText(user.description) + "</p>",
          "  <code>" + escapeText(user.email) + "<br>" + escapeText(user.password) + "</code>",
          '  <button class="button button-small button-ghost" type="button" data-demo-login="' + escapeText(user.email) + '">Use this account</button>',
          "</article>"
        ].join("");
      }).join("");

      demoGrid.addEventListener("click", function (event) {
        const trigger = event.target.closest("[data-demo-login]");
        if (!trigger) {
          return;
        }

        const email = trigger.getAttribute("data-demo-login");
        const user = data.demoUsers.find(function (entry) {
          return entry.email === email;
        });
        if (user) {
          setSession(user);
          showToast("Logged in as " + user.name + ".");
          redirectAfterLogin();
        }
      });
    }

    if (loginForm) {
      loginForm.addEventListener("submit", function (event) {
        event.preventDefault();
        const formData = new FormData(loginForm);
        const email = String(formData.get("email") || "").trim().toLowerCase();
        const password = String(formData.get("password") || "");
        const user = data.demoUsers.find(function (entry) {
          return entry.email === email && entry.password === password;
        });

        if (!user) {
          showToast("No matching demo account.");
          return;
        }

        setSession(user);
        showToast("Logged in as " + user.name + ".");
        redirectAfterLogin();
      });
    }
  }

  function redirectAfterLogin() {
    const params = new URLSearchParams(window.location.search);
    const next = params.get("next");
    window.setTimeout(function () {
      window.location.href = next || "dashboard.html";
    }, 250);
  }

  function renderDiscover() {
    mountDiscoverGrid();
  }

  function renderCreatorPage() {
    const hero = document.querySelector("[data-creator-hero]");
    const feed = document.querySelector("[data-creator-feed]");
    const requestForm = document.querySelector("[data-request-form]");
    const related = document.querySelector("[data-related-creators]");
    const params = new URLSearchParams(window.location.search);
    const creator = findCreator(params.get("id"));
    const session = getSession();

    if (hero) {
      hero.innerHTML = [
        '<img class="creator-profile-cover" src="' + escapeText(creator.cover) + '" alt="' + escapeText(creator.name) + ' cover">',
        '<div class="creator-hero-overlay">',
        '  <div class="profile-summary">',
        '    <div class="creator-profile-header">',
        '      <img class="profile-avatar" src="' + escapeText(creator.avatar) + '" alt="' + escapeText(creator.name) + ' avatar">',
        "      <div>",
        '        <span class="eyebrow">Creator profile</span>',
        "        <h1>" + escapeText(creator.name) + "</h1>",
        "        <p>" + escapeText(creator.handle) + " . " + escapeText(creator.location) + " . " + escapeText(creator.responseTime) + "</p>",
        "      </div>",
        "    </div>",
        "    <p>" + escapeText(creator.bio) + "</p>",
        '    <div class="metric-row">',
        '      <span class="info-pill">' + creator.subscribers + " subscribers</span>",
        '      <span class="info-pill">' + escapeText(creator.responseTime) + "</span>",
        '      <span class="info-pill">' + escapeText(creator.weeklyDrops) + "</span>",
        "    </div>",
        '    <div class="hero-actions">',
        '      <button class="button" type="button" data-subscribe-creator="' + escapeText(creator.id) + '">' + (isSubscribed(creator.id) ? "Membership active" : "Subscribe for EUR " + creator.membershipPrice + "/month") + "</button>",
        '      <a class="button button-ghost" href="messages.html?id=' + escapeText(creator.id) + '">Open chat</a>',
        "    </div>",
        "  </div>",
        '  <aside class="profile-pricing">',
        '    <span class="eyebrow">Membership tier</span>',
        "    <strong>EUR " + creator.membershipPrice + "</strong>",
        "    <p>Chat access, request submission and pay-per-view access to locked foot pictures and foot videos.</p>",
        '    <div class="creator-chip-list">' + creator.medals.map(function (medal) {
          return '<span class="medal">' + escapeText(medal) + "</span>";
        }).join("") + "</div>",
        "  </aside>",
        "</div>"
      ].join("");
    }

    if (feed) {
      feed.innerHTML = creator.posts.map(function (post) {
        const subscribed = isSubscribed(creator.id);
        const unlocked = isUnlocked(post.id);
        const payButtonLabel = subscribed ? "Unlock for EUR " + post.price : "Subscribe first";

        return [
          '<article class="feed-card">',
          '  <div class="feed-card-media-wrap">',
          '    <img class="feed-card-media" src="' + escapeText(post.media) + '" alt="' + escapeText(post.title) + '">',
          post.type === "reel"
            ? '    <div class="feed-preview-overlay" data-preview-state="' + escapeText(post.id) + '"><div><strong>2 second teaser</strong><p>' + escapeText(unlocked ? "Unlocked locally." : "Click preview, then unlock the full clip.") + '</p><div class="preview-meter" data-preview-meter="' + escapeText(post.id) + '"><span></span></div></div></div>'
            : "",
          !unlocked ? [
            '    <div class="feed-card-lock">',
            '      <span class="feed-pill">' + payButtonLabel + "</span>",
            "    </div>"
          ].join("") : "",
          "  </div>",
          '  <div class="feed-card-body">',
          "    <div>",
          '      <span class="eyebrow">' + escapeText(post.meta) + "</span>",
          "      <h3>" + escapeText(post.title) + "</h3>",
          "      <p>" + escapeText(post.description) + "</p>",
          "    </div>",
          '    <div class="feed-card-actions">',
          post.type === "reel"
            ? '      <button class="button button-small button-ghost" type="button" data-preview-reel="' + escapeText(post.id) + '">' + (unlocked ? "Replay teaser" : "Watch 2s teaser") + "</button>"
            : "",
          '      <button class="button button-small" type="button" data-unlock-post="' + escapeText(post.id) + '">' + (unlocked ? "Unlocked" : "Pay EUR " + post.price) + "</button>",
          "    </div>",
          "  </div>",
          "</article>"
        ].join("");
      }).join("");

      feed.onclick = function (event) {
        const unlockTrigger = event.target.closest("[data-unlock-post]");
        if (unlockTrigger) {
          const postId = unlockTrigger.getAttribute("data-unlock-post");
          const post = creator.posts.find(function (entry) {
            return entry.id === postId;
          });
          if (post) {
            openPaymentModal(creator, post);
          }
          return;
        }

        const previewTrigger = event.target.closest("[data-preview-reel]");
        if (previewTrigger) {
          const postId = previewTrigger.getAttribute("data-preview-reel");
          playPreview(postId);
        }
      };
    }

    if (hero) {
      hero.onclick = function (event) {
        const trigger = event.target.closest("[data-subscribe-creator]");
        if (!trigger) {
          return;
        }
        handleSubscribe(creator.id);
      };
    }

    if (requestForm) {
      requestForm.onsubmit = function (event) {
        event.preventDefault();
        if (!requireFanSession(creator.id)) {
          return;
        }
        if (!isSubscribed(creator.id)) {
          showToast("Start a membership before sending a custom request.");
          return;
        }

        const formData = new FormData(requestForm);
        addRequest({
          id: "request-" + Date.now(),
          creatorId: creator.id,
          creatorName: creator.name,
          userName: session ? session.name : "Fan",
          requestType: formData.get("requestType"),
          budget: formData.get("budget"),
          deliveryWindow: formData.get("deliveryWindow"),
          brief: formData.get("brief"),
          createdAt: currentDateString()
        });
        requestForm.reset();
        showToast("Custom request saved locally.");
      };
    }

    if (related) {
      related.innerHTML = [
        '<span class="eyebrow">Also trending</span>',
        "<h3>Keep browsing</h3>",
        data.creators
          .filter(function (entry) {
            return entry.id !== creator.id;
          })
          .slice(0, 2)
          .map(function (entry) {
            return [
              '<div class="request-card">',
              "  <strong>" + escapeText(entry.name) + "</strong>",
              "  <p>EUR " + entry.membershipPrice + "/month . " + escapeText(entry.responseTime) + "</p>",
              '  <div class="request-card-actions"><a class="button button-small button-ghost" href="creator.html?id=' + escapeText(entry.id) + '">Open</a></div>',
              "</div>"
            ].join("");
          })
          .join("")
      ].join("");
    }

    const paymentModal = document.querySelector("[data-payment-modal]");
    if (paymentModal) {
      paymentModal.onclick = function (event) {
        if (event.target === paymentModal || event.target.closest("[data-close-modal]")) {
          closePaymentModal();
        }

        const confirm = event.target.closest("[data-confirm-unlock]");
        if (confirm && activePayment) {
          const unlockedTitle = activePayment.post.title;
          saveUnlock(activePayment.post.id);
          closePaymentModal();
          showToast(unlockedTitle + " unlocked locally.");
          renderCreatorPage();
        }
      };
    }
  }

  function handleSubscribe(creatorId) {
    if (!requireFanSession(creatorId)) {
      return;
    }

    if (isSubscribed(creatorId)) {
      showToast("Membership already active.");
      return;
    }

    saveMembership(creatorId);
    showToast("Membership activated locally.");
    renderCreatorPage();
  }

  function playPreview(postId) {
    const meter = document.querySelector('[data-preview-meter="' + postId + '"]');
    const overlay = document.querySelector('[data-preview-state="' + postId + '"]');
    if (!meter || !overlay) {
      return;
    }

    meter.classList.remove("is-running");
    void meter.offsetWidth;
    meter.classList.add("is-running");
    overlay.querySelector("p").textContent = "Preview running for 2 seconds...";

    window.setTimeout(function () {
      overlay.querySelector("p").textContent = "Preview finished. Unlock the full clip to continue.";
      meter.classList.remove("is-running");
    }, 2100);
  }

  function openPaymentModal(creator, post) {
    if (!requireFanSession(creator.id)) {
      return;
    }

    if (!isSubscribed(creator.id)) {
      showToast("Start the membership before unlocking pay-per-view posts.");
      return;
    }

    if (isUnlocked(post.id)) {
      showToast("This post is already unlocked.");
      return;
    }

    activePayment = { creator: creator, post: post };
    const modal = document.querySelector("[data-payment-modal]");
    const content = document.querySelector("[data-modal-content]");
    if (!modal || !content) {
      return;
    }

    const reference = "FNF-" + String(Date.now()).slice(-6);
    content.innerHTML = [
      '<span class="eyebrow">Manual payment confirmation</span>',
      "<h2>" + escapeText(post.title) + "</h2>",
      "<p>This prototype does not process payments. Use your external payment method, then confirm it here to unlock the post locally.</p>",
      '<div class="payment-steps">',
      '  <div class="payment-step"><strong>Step 1</strong><p>Send <strong>EUR ' + post.price + "</strong> externally to the creator or studio payout channel.</p></div>",
      '  <div class="payment-step"><strong>Step 2</strong><p>Use reference <strong>' + reference + "</strong> so the creator can match the payment later.</p></div>",
      '  <div class="payment-step"><strong>Step 3</strong><p>Click the confirmation button below to simulate an approved unlock in this front-end prototype.</p></div>',
      "</div>",
      '<div class="hero-actions">',
      '  <button class="button" type="button" data-confirm-unlock>Mark as paid and unlock</button>',
      '  <button class="button button-ghost" type="button" data-close-modal>Cancel</button>',
      "</div>"
    ].join("");

    modal.classList.remove("is-hidden");
  }

  function closePaymentModal() {
    const modal = document.querySelector("[data-payment-modal]");
    if (!modal) {
      return;
    }
    modal.classList.add("is-hidden");
    activePayment = null;
  }

  function renderMessages() {
    const session = getSession();
    const threadList = document.querySelector("[data-thread-list]");
    const threadPanel = document.querySelector("[data-thread-panel]");
    const params = new URLSearchParams(window.location.search);

    if (!threadList || !threadPanel) {
      return;
    }

    if (!session) {
      threadList.innerHTML = "";
      threadPanel.innerHTML = [
        '<div class="thread-empty">',
        "  <div>",
        "    <h2>Log in to open your inbox.</h2>",
        "    <p>Use the fan demo account to message subscribed creators, or the creator account to view the mocked inbox.</p>",
        '    <a class="button" href="login.html?next=' + encodeURIComponent("messages.html") + '">Go to login</a>',
        "  </div>",
        "</div>"
      ].join("");
      return;
    }

    if (session.role === "creator") {
      renderCreatorInbox(threadList, threadPanel, session, params.get("thread"));
      return;
    }

    renderFanInbox(threadList, threadPanel, params.get("id"));
  }

  function renderFanInbox(threadList, threadPanel, preferredCreatorId) {
    const fanChats = getFanChats();
    const memberships = getMemberships();
    const selectedCreator = findCreator(preferredCreatorId || memberships[0] || data.creators[0].id);
    const selectedMessages = fanChats[selectedCreator.id] || [];

    threadList.innerHTML = data.creators.map(function (creator) {
      const messages = fanChats[creator.id] || [];
      const lastMessage = messages[messages.length - 1];
      const active = creator.id === selectedCreator.id ? "thread-card is-active" : "thread-card";
      const status = isSubscribed(creator.id) ? "membership active" : "membership needed";
      return [
        '<article class="' + active + '" data-open-creator-thread="' + escapeText(creator.id) + '">',
        '  <div class="thread-card-head">',
        '    <img class="thread-avatar" src="' + escapeText(creator.avatar) + '" alt="' + escapeText(creator.name) + ' avatar">',
        "    <div>",
        "      <strong>" + escapeText(creator.name) + "</strong>",
        "      <p>" + escapeText(lastMessage ? lastMessage.text : "No messages yet") + "</p>",
        "    </div>",
        "  </div>",
        '  <div class="info-row"><span class="meta-label">' + escapeText(status) + '</span><span class="meta-label">' + escapeText(lastMessage ? lastMessage.time : "--:--") + "</span></div>",
        "</article>"
      ].join("");
    }).join("");

    threadList.onclick = function (event) {
      const thread = event.target.closest("[data-open-creator-thread]");
      if (!thread) {
        return;
      }
      const creatorId = thread.getAttribute("data-open-creator-thread");
      window.location.href = "messages.html?id=" + encodeURIComponent(creatorId);
    };

    threadPanel.innerHTML = renderFanThreadPanel(selectedCreator, selectedMessages);
    bindFanComposer(selectedCreator);
  }

  function renderFanThreadPanel(creator, messages) {
    const subscribed = isSubscribed(creator.id);
    return [
      '<div class="message-panel-head">',
      '  <div class="profile-meta">',
      '    <img class="thread-avatar" src="' + escapeText(creator.avatar) + '" alt="' + escapeText(creator.name) + ' avatar">',
      "    <div>",
      "      <strong>" + escapeText(creator.name) + "</strong>",
      "      <p>" + escapeText(subscribed ? creator.responseTime : "Subscribe to enable replies and custom requests.") + "</p>",
      "    </div>",
      "  </div>",
      '  <div class="hero-actions">',
      '    <a class="button button-small button-ghost" href="creator.html?id=' + escapeText(creator.id) + '">Open profile</a>',
      "  </div>",
      "</div>",
      '<div class="message-stream">' + messages.map(function (message) {
        return [
          '<div class="message-bubble ' + (message.from === "user" ? "user" : "remote") + '">',
          "  " + escapeText(message.text),
          "  <small>" + escapeText(message.time) + "</small>",
          "</div>"
        ].join("");
      }).join("") + "</div>",
      '<form class="message-composer" data-fan-composer="' + escapeText(creator.id) + '">',
      '  <textarea name="message" placeholder="' + escapeText(subscribed ? "Send a direct message..." : "Subscribe to this creator before sending messages.") + '" ' + (subscribed ? "" : "disabled") + "></textarea>",
      '  <button class="button" type="submit" ' + (subscribed ? "" : "disabled") + '>Send</button>',
      "</form>"
    ].join("");
  }

  function bindFanComposer(creator) {
    const form = document.querySelector('[data-fan-composer="' + creator.id + '"]');
    if (!form) {
      return;
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      const input = form.querySelector('textarea[name="message"]');
      const text = String(input.value || "").trim();
      if (!text) {
        return;
      }

      const fanChats = getFanChats();
      const thread = fanChats[creator.id] || [];
      thread.push({
        from: "user",
        text: text,
        time: currentTime()
      });
      fanChats[creator.id] = thread;
      writeStore(KEYS.fanChats, fanChats);
      input.value = "";
      renderMessages();

      window.setTimeout(function () {
        const refreshedChats = getFanChats();
        const refreshedThread = refreshedChats[creator.id] || [];
        refreshedThread.push({
          from: "creator",
          text: creator.autoReplies[Math.floor(Math.random() * creator.autoReplies.length)],
          time: currentTime()
        });
        refreshedChats[creator.id] = refreshedThread;
        writeStore(KEYS.fanChats, refreshedChats);
        renderMessages();
      }, 700);
    });
  }

  function renderCreatorInbox(threadList, threadPanel, session, preferredThreadId) {
    const creator = findCreator(session.creatorId);
    const inbox = getCreatorInbox()[creator.id] || [];
    const selectedThread = inbox.find(function (thread) {
      return thread.id === preferredThreadId;
    }) || inbox[0];

    threadList.innerHTML = inbox.length ? inbox.map(function (thread) {
      const active = selectedThread && thread.id === selectedThread.id ? "thread-card is-active" : "thread-card";
      const lastMessage = thread.messages[thread.messages.length - 1];
      return [
        '<article class="' + active + '" data-open-inbox-thread="' + escapeText(thread.id) + '">',
        '  <div class="thread-card-head">',
        '    <img class="thread-avatar" src="' + escapeText(thread.avatar) + '" alt="' + escapeText(thread.fanName) + ' avatar">',
        "    <div>",
        "      <strong>" + escapeText(thread.fanName) + "</strong>",
        "      <p>" + escapeText(lastMessage ? lastMessage.text : "No messages yet") + "</p>",
        "    </div>",
        "  </div>",
        '  <div class="info-row"><span class="meta-label">' + (thread.unread ? thread.unread + " unread" : "caught up") + '</span><span class="meta-label">' + escapeText(thread.lastSeen) + "</span></div>",
        "</article>"
      ].join("");
    }).join("") : '<div class="empty-state"><div><strong>No inbox threads yet.</strong><p>Creator inbox threads are seeded for the main demo account only.</p></div></div>';

    threadList.onclick = function (event) {
      const trigger = event.target.closest("[data-open-inbox-thread]");
      if (!trigger) {
        return;
      }
      const threadId = trigger.getAttribute("data-open-inbox-thread");
      window.location.href = "messages.html?thread=" + encodeURIComponent(threadId);
    };

    if (!selectedThread) {
      threadPanel.innerHTML = '<div class="thread-empty"><div><h2>No creator inbox selected.</h2><p>Seed a thread in local storage to expand this mockup further.</p></div></div>';
      return;
    }

    threadPanel.innerHTML = [
      '<div class="message-panel-head">',
      '  <div class="profile-meta">',
      '    <img class="thread-avatar" src="' + escapeText(selectedThread.avatar) + '" alt="' + escapeText(selectedThread.fanName) + ' avatar">',
      "    <div>",
      "      <strong>" + escapeText(selectedThread.fanName) + "</strong>",
      "      <p>Inbox for " + escapeText(creator.name) + "</p>",
      "    </div>",
      "  </div>",
      '  <span class="info-pill">' + escapeText(selectedThread.lastSeen) + "</span>",
      "</div>",
      '<div class="message-stream">' + selectedThread.messages.map(function (message) {
        return [
          '<div class="message-bubble ' + (message.from === "creator" ? "user" : "remote") + '">',
          "  " + escapeText(message.text),
          "  <small>" + escapeText(message.time) + "</small>",
          "</div>"
        ].join("");
      }).join("") + "</div>",
      '<div class="thread-empty"><div><p>This creator inbox is read-only in the prototype. Wire it to real messaging when the backend is ready.</p></div></div>'
    ].join("");
  }

  function renderDashboard() {
    const header = document.querySelector("[data-dashboard-header]");
    const content = document.querySelector("[data-dashboard-content]");
    const session = getSession();

    if (!header || !content) {
      return;
    }

    if (!session) {
      header.innerHTML = [
        '<span class="eyebrow">Dashboard</span>',
        "<h1>Log in to personalize the dashboard.</h1>",
        "<p>The fan account shows memberships, unlocks and requests. The creator account shows medals, requests and a mocked inbox snapshot.</p>",
        '<div class="hero-actions"><a class="button" href="login.html?next=' + encodeURIComponent("dashboard.html") + '">Use demo login</a></div>'
      ].join("");
      content.innerHTML = [
        '<section class="dashboard-card"><span class="eyebrow">Preview</span><h3>Fan view</h3><p>Membership count, unlocked posts and outgoing custom requests.</p></section>',
        '<section class="dashboard-card"><span class="eyebrow">Preview</span><h3>Creator view</h3><p>Medals, recent demand and inbox activity for the seeded creator account.</p></section>'
      ].join("");
      return;
    }

    if (session.role === "creator") {
      renderCreatorDashboard(header, content, session);
      return;
    }

    renderFanDashboard(header, content, session);
  }

  function renderFanDashboard(header, content, session) {
    const memberships = getMemberships();
    const unlocks = getUnlocks();
    const requests = getRequests();
    const activeCreators = data.creators.filter(function (creator) {
      return memberships.includes(creator.id);
    });
    const unlockedPosts = data.creators.flatMap(function (creator) {
      return creator.posts.filter(function (post) {
        return unlocks.includes(post.id);
      }).map(function (post) {
        return {
          creatorName: creator.name,
          title: post.title,
          price: post.price
        };
      });
    });

    header.innerHTML = [
      '<span class="eyebrow">Fan dashboard</span>',
      "<h1>Welcome back, " + escapeText(session.name) + ".</h1>",
      "<p>Your prototype activity is stored in this browser only. Use it to pressure-test the membership, unlock and request flow before you add a real backend.</p>",
      '<div class="dashboard-metrics">',
      '  <article class="dashboard-metric"><strong>' + memberships.length + "</strong><span>active memberships</span></article>",
      '  <article class="dashboard-metric"><strong>' + unlocks.length + "</strong><span>paid unlocks</span></article>",
      '  <article class="dashboard-metric"><strong>' + requests.length + "</strong><span>custom requests sent</span></article>",
      "</div>"
    ].join("");

    content.innerHTML = [
      '<section class="dashboard-card">',
      '  <span class="eyebrow">Memberships</span>',
      "  <h3>Current creators</h3>",
      '  <div class="dashboard-card-list">' + (activeCreators.length
        ? activeCreators.map(function (creator) {
          return [
            '<div class="membership-card">',
            "  <strong>" + escapeText(creator.name) + "</strong>",
            "  <p>EUR " + creator.membershipPrice + "/month . " + escapeText(creator.responseTime) + "</p>",
            '  <div class="request-card-actions"><a class="button button-small button-ghost" href="messages.html?id=' + escapeText(creator.id) + '">Message</a><a class="button button-small" href="creator.html?id=' + escapeText(creator.id) + '">View profile</a></div>',
            "</div>"
          ].join("");
        }).join("")
        : '<div class="empty-state"><div><strong>No memberships yet.</strong><p>Start with a creator profile to activate chat and custom requests.</p></div></div>') + "</div>",
      "</section>",
      '<section class="dashboard-card">',
      '  <span class="eyebrow">Unlocks</span>',
      "  <h3>Unlocked foot content</h3>",
      '  <div class="dashboard-card-list">' + (unlockedPosts.length
        ? unlockedPosts.map(function (post) {
          return '<div class="unlock-card"><strong>' + escapeText(post.title) + '</strong><p>' + escapeText(post.creatorName) + " . EUR " + post.price + "</p></div>";
        }).join("")
        : '<div class="empty-state"><div><strong>No unlocked posts yet.</strong><p>Subscribe to a creator, then confirm a manual payment to unlock foot pictures or foot videos.</p></div></div>') + "</div>",
      "</section>",
      '<section class="dashboard-card">',
      '  <span class="eyebrow">Requests</span>',
      "  <h3>Custom requests</h3>",
      '  <div class="request-list">' + (requests.length
        ? requests.map(function (request) {
          return [
            '<div class="request-card">',
            "  <strong>" + escapeText(request.requestType) + " for " + escapeText(request.creatorName) + "</strong>",
            "  <p>Budget EUR " + escapeText(request.budget) + " . " + escapeText(request.deliveryWindow) + " . " + escapeText(request.createdAt) + "</p>",
            "  <p>" + escapeText(request.brief) + "</p>",
            "</div>"
          ].join("");
        }).join("")
        : '<div class="empty-state"><div><strong>No custom requests yet.</strong><p>Submit one from a creator profile after activating a membership.</p></div></div>') + "</div>",
      "</section>",
      '<section class="dashboard-card">',
      '  <span class="eyebrow">Leaderboard</span>',
      "  <h3>Best creators this week</h3>",
      '  <div class="leaderboard-list">' + data.creators
        .slice()
        .sort(function (left, right) {
          return right.medalScore - left.medalScore;
        })
        .map(renderLeaderboardRow)
        .join("") + "</div>",
      "</section>"
    ].join("");
  }

  function renderCreatorDashboard(header, content, session) {
    const creator = findCreator(session.creatorId);
    const creatorRequests = getRequests().filter(function (request) {
      return request.creatorId === creator.id;
    });
    const inbox = getCreatorInbox()[creator.id] || [];

    header.innerHTML = [
      '<span class="eyebrow">Creator dashboard</span>',
      "<h1>" + escapeText(creator.name) + " performance snapshot.</h1>",
      "<p>This view is mocked for the seeded creator account. It shows the profile metrics, incoming custom requests and inbox activity you would later back with real services.</p>",
      '<div class="dashboard-metrics">',
      '  <article class="dashboard-metric"><strong>' + creator.subscribers + "</strong><span>subscribers</span></article>",
      '  <article class="dashboard-metric"><strong>' + creator.posts.length + "</strong><span>foot posts</span></article>",
      '  <article class="dashboard-metric"><strong>' + creatorRequests.length + "</strong><span>incoming requests</span></article>",
      "</div>"
    ].join("");

    content.innerHTML = [
      '<section class="dashboard-card">',
      '  <span class="eyebrow">Medals</span>',
      "  <h3>Current ranking</h3>",
      "  <p>Use this area later for platform-level scoring, response SLAs and retention metrics.</p>",
      '  <div class="creator-chip-list">' + creator.medals.map(function (medal) {
        return '<span class="medal">' + escapeText(medal) + "</span>";
      }).join("") + "</div>",
      "</section>",
      '<section class="dashboard-card">',
      '  <span class="eyebrow">Profile</span>',
      "  <h3>Membership offer</h3>",
      "  <p>EUR " + creator.membershipPrice + "/month . " + escapeText(creator.weeklyDrops) + " . " + escapeText(creator.responseTime) + "</p>",
      '  <div class="request-card-actions"><a class="button button-small button-ghost" href="creator.html?id=' + escapeText(creator.id) + '">Open public page</a></div>',
      "</section>",
      '<section class="dashboard-card">',
      '  <span class="eyebrow">Incoming requests</span>',
      "  <h3>Recent briefs</h3>",
      '  <div class="request-list">' + (creatorRequests.length
        ? creatorRequests.map(function (request) {
          return [
            '<div class="request-card">',
            "  <strong>" + escapeText(request.userName) + " . EUR " + escapeText(request.budget) + "</strong>",
            "  <p>" + escapeText(request.requestType) + " . " + escapeText(request.deliveryWindow) + "</p>",
            "  <p>" + escapeText(request.brief) + "</p>",
            "</div>"
          ].join("");
        }).join("")
        : '<div class="empty-state"><div><strong>No incoming requests yet.</strong><p>Use the fan demo account to submit one from this creator profile.</p></div></div>') + "</div>",
      "</section>",
      '<section class="dashboard-card">',
      '  <span class="eyebrow">Inbox snapshot</span>',
      "  <h3>Active fans</h3>",
      '  <div class="request-list">' + (inbox.length
        ? inbox.map(function (thread) {
          return '<div class="request-card"><strong>' + escapeText(thread.fanName) + '</strong><p>' + escapeText(thread.lastSeen) + " . " + thread.unread + " unread</p></div>";
        }).join("")
        : '<div class="empty-state"><div><strong>No inbox activity yet.</strong><p>Seed inbox threads in local storage if you want to expand the creator view.</p></div></div>') + "</div>",
      "</section>"
    ].join("");
  }

  function renderOnboarding() {
    const form = document.querySelector("[data-creator-application-form]");
    const status = document.querySelector("[data-application-status]");
    const applications = getApplications();

    if (status && applications.length) {
      const latest = applications[0];
      status.innerHTML = [
        "<strong>Latest local application: " + escapeText(latest.displayName) + "</strong>",
        "<p>EUR " + escapeText(latest.membershipPrice) + "/month . saved on " + escapeText(latest.createdAt) + "</p>"
      ].join("");
    }

    if (!form) {
      return;
    }

    form.onsubmit = function (event) {
      event.preventDefault();
      const formData = new FormData(form);
      addApplication({
        displayName: formData.get("displayName"),
        membershipPrice: formData.get("membershipPrice"),
        payoutContact: formData.get("payoutContact"),
        bio: formData.get("bio"),
        portfolio: formData.get("portfolio"),
        createdAt: currentDateString()
      });
      form.reset();
      renderOnboarding();
      showToast("Creator application saved locally.");
    };
  }

  function initPage() {
    const page = document.body.getAttribute("data-page");

    if (page === "home") {
      renderHome();
      return;
    }

    if (page === "login") {
      renderLogin();
      return;
    }

    if (page === "discover") {
      renderDiscover();
      return;
    }

    if (page === "creator") {
      renderCreatorPage();
      return;
    }

    if (page === "messages") {
      renderMessages();
      return;
    }

    if (page === "dashboard") {
      renderDashboard();
      return;
    }

    if (page === "onboarding") {
      renderOnboarding();
    }
  }

  ensureDefaults();
  updateSharedUi();
  initMobileMenu();
  initPage();
})();

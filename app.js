
const $ = id => document.getElementById(id);

const sampleUsers = [
  {id:"GABX-000002",name:"Alex Morgan",username:"@alex",initial:"A"},
  {id:"GABX-000003",name:"Daniel Smith",username:"@daniel",initial:"D"},
  {id:"GABX-000004",name:"Sarah Wilson",username:"@sarah",initial:"S"}
];

let chats = [
  {
    ...sampleUsers[0],
    messages:[
      {text:"Hello! Welcome to GAB-X CHAT.",mine:false,time:"10:30"}
    ]
  },
  {
    ...sampleUsers[1],
    messages:[
      {text:"GAB-X loyihasi qanday ketmoqda?",mine:false,time:"11:15"}
    ]
  }
];

let activeUser = null;

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&":"&amp;",
    "<":"&lt;",
    ">":"&gt;",
    '"':"&quot;",
    "'":"&#039;"
  })[char]);
}

function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(
    () => el.classList.remove("show"), 2600
  );
}

function showPage(page) {
  const names = {
    messages:"Xabarlar",
    newChat:"Yangi suhbat",
    premium:"GAB-X Premium",
    profile:"Shaxsiy profil",
    admin:"CEO Dashboard"
  };

  document.querySelectorAll(".page").forEach(p =>
    p.classList.remove("active")
  );

  const target = $(page + "Page");
  if (!target) return;

  target.classList.add("active");
  $("pageTitle").textContent = names[page] || "GAB-X CHAT";

  document.querySelector(".sidebar").classList.remove("open");

  if (page === "messages") renderChats();
}

document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () =>
    showPage(button.dataset.page)
  );
});

function renderChats(filter = "") {
  const container = $("conversationItems");
  const query = filter.toLowerCase();

  const filtered = chats.filter(user =>
    user.name.toLowerCase().includes(query) ||
    user.username.toLowerCase().includes(query) ||
    user.id.toLowerCase().includes(query)
  );

  container.innerHTML = filtered.map(user => {
    const last = user.messages[user.messages.length - 1];

    return `
      <button class="chat-item ${
        activeUser?.id === user.id ? "selected" : ""
      }" data-id="${escapeHTML(user.id)}">
        <div class="avatar">${escapeHTML(user.initial)}</div>
        <div class="chat-item-info">
          <b>${escapeHTML(user.name)}</b>
          <small>${escapeHTML(last?.text || "Suhbatni boshlang")}</small>
        </div>
      </button>
    `;
  }).join("");

  container.querySelectorAll("[data-id]").forEach(button => {
    button.addEventListener("click", () => {
      openChat(button.dataset.id);
    });
  });

  const sidebar = $("chatList");
  sidebar.innerHTML = filtered.map(user => `
    <button class="chat-item ${
      activeUser?.id === user.id ? "selected" : ""
    }" data-id="${escapeHTML(user.id)}">
      <div class="avatar">${escapeHTML(user.initial)}</div>
      <div class="chat-item-info">
        <b>${escapeHTML(user.name)}</b>
        <small>${escapeHTML(user.username)}</small>
      </div>
    </button>
  `).join("");

  sidebar.querySelectorAll("[data-id]").forEach(button => {
    button.addEventListener("click", () => {
      openChat(button.dataset.id);
    });
  });
}

function openChat(id) {
  const user = chats.find(u => u.id === id);
  if (!user) return;

  activeUser = user;

  $("emptyChat").classList.add("hidden");
  $("activeChat").classList.remove("hidden");

  $("chatName").textContent = user.name;
  $("chatAvatar").textContent = user.initial;
  $("chatStatus").textContent =
    user.username + " · " + user.id;

  document.querySelector(".chat-layout").classList.add("chat-open");

  renderMessages();
  renderChats();
}

function renderMessages() {
  if (!activeUser) return;

  $("messages").innerHTML = activeUser.messages.map(msg => `
    <div class="message ${msg.mine ? "mine" : ""}">
      <div class="message-bubble">${escapeHTML(msg.text)}</div>
      <time>${escapeHTML(msg.time)}</time>
    </div>
  `).join("");

  $("messages").scrollTop = $("messages").scrollHeight;
}

function sendMessage() {
  if (!activeUser) {
    toast("Avval suhbatni tanlang.");
    return;
  }

  const input = $("messageInput");
  const text = input.value.trim();

  if (!text) return;

  const now = new Date();
  const time = now.toLocaleTimeString("uz-UZ", {
    hour:"2-digit",
    minute:"2-digit"
  });

  activeUser.messages.push({
    text,
    mine:true,
    time
  });

  input.value = "";
  renderMessages();
  renderChats();
}

$("sendButton").addEventListener("click", sendMessage);

$("messageInput").addEventListener("keydown", event => {
  if (event.key === "Enter") sendMessage();
});

$("searchChats").addEventListener("input", event => {
  renderChats(event.target.value);
});

function createChat(user) {
  if (!user) return;

  let existing = chats.find(u => u.id === user.id);

  if (!existing) {
    existing = {...user,messages:[]};
    chats.unshift(existing);
  }

  showPage("messages");
  openChat(existing.id);
}

$("newChat").addEventListener("click", () =>
  showPage("newChat")
);

$("emptyNewChat").addEventListener("click", () =>
  showPage("newChat")
);

$("findUser").addEventListener("click", () => {
  const query = $("userSearch").value.trim().toLowerCase();

  if (!query) {
    toast("Username yoki ID kiriting.");
    return;
  }

  const found = sampleUsers.find(user =>
    user.id.toLowerCase() === query ||
    user.username.toLowerCase() === query ||
    user.name.toLowerCase() === query
  );

  if (!found) {
    $("searchResult").innerHTML =
      '<p class="muted">Foydalanuvchi topilmadi.</p>';
    return;
  }

  $("searchResult").innerHTML = `
    <div class="chat-item">
      <div class="avatar">${escapeHTML(found.initial)}</div>
      <div class="chat-item-info">
        <b>${escapeHTML(found.name)}</b>
        <small>${escapeHTML(found.id)}</small>
      </div>
      <button class="primary" id="startFoundChat">Yozish</button>
    </div>
  `;

  $("startFoundChat").addEventListener("click", () => {
    createChat(found);
  });
});

$("themeToggle").addEventListener("click", () => {
  document.body.classList.toggle("light");
  toast(
    document.body.classList.contains("light")
      ? "Light mode yoqildi."
      : "Dark mode yoqildi."
  );
});

$("mobileMenu").addEventListener("click", () => {
  document.querySelector(".sidebar").classList.toggle("open");
});

$("attachButton").addEventListener("click", () => {
  $("fileInput").click();
});

$("fileInput").addEventListener("change", event => {
  const file = event.target.files[0];
  if (!file) return;

  $("fileNotice").textContent =
    "Tanlangan fayl: " + file.name +
    ". Haqiqiy yuborish uchun backend kerak.";

  event.target.value = "";
});

$("saveProfile").addEventListener("click", () => {
  const name = $("profileName").value.trim();

  if (!name) {
    toast("Ismni kiriting.");
    return;
  }

  $("sideName").textContent = name;
  toast("Profil interfeysda yangilandi.");
});

document.querySelectorAll(".premiumBuy").forEach(button => {
  button.addEventListener("click", () => {
    toast("To‘lov tizimi hali ulanmagan.");
  });
});

$("grantPremium").addEventListener("click", () => {
  const id = $("adminUserId").value.trim();
  const days = $("adminDuration").value;

  if (!id) {
    toast("Foydalanuvchi ID kiriting.");
    return;
  }

  $("adminNotice").textContent =
    "Demo: " + id + " uchun " + days +
    " kunlik Premium so‘rovi tayyorlandi. Server vakolati yo‘q.";

  toast("Bu amal hali haqiqiy Premium bermaydi.");
});

$("chatOptions").addEventListener("click", () => {
  toast("Suhbat sozlamalari keyingi bosqichda.");
});

$("logout").addEventListener("click", () => {
  toast("Demo rejimida chiqish.");
});

renderChats();

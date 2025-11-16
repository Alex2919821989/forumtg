// Простая фронтенд-логика: хранение жалоб в localStorage, админ-панель, ответы, экспорт
const STORAGE_KEY = "daivinaka_bot_complaints_v1";

// элементы
const complaintForm = document.getElementById("complaintForm");
const complainantName = document.getElementById("complainantName");
const targetName = document.getElementById("targetName");
const complaintText = document.getElementById("complaintText");
const complaintMessage = document.getElementById("complaintMessage");
const clearFormBtn = document.getElementById("clearFormBtn");

const adminOpenBtn = document.getElementById("adminOpenBtn");
const adminModal = document.getElementById("adminModal");
const adminClose = document.getElementById("adminClose");
const adminLoginBtn = document.getElementById("adminLoginBtn");
const adminPassInput = document.getElementById("adminPass");
const adminAuthMsg = document.getElementById("adminAuthMsg");
const adminPanel = document.getElementById("adminPanel");
const adminLogoutBtn = document.getElementById("adminLogoutBtn");
const complaintsListEl = document.getElementById("complaintsList");
const exportBtn = document.getElementById("exportBtn");
const clearAllBtn = document.getElementById("clearAllBtn");

// admin password (по умолчанию, можно поменять)
const ADMIN_PASSWORD = "admin123"; // поменяй на свой пароль!

let complaints = loadComplaints();

// ----------------- утилиты -----------------
function loadComplaints(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    if(!Array.isArray(arr)) return [];
    return arr;
  }catch(e){ console.error(e); return []; }
}
function saveComplaints(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(complaints));
}

// ----------------- форма жалобы -----------------
complaintForm.addEventListener("submit", (e)=>{
  e.preventDefault();
  const from = complainantName.value.trim();
  const target = targetName.value.trim();
  const text = complaintText.value.trim();
  if(!from || !target || text.length < 5){
    complaintMessage.style.color = "#ffcccb";
    complaintMessage.textContent = "Заполните все поля (описание минимум 5 символов).";
    return;
  }
  const item = {
    id: Date.now(),
    from, target, text,
    createdAt: new Date().toISOString(),
    answer: null,
    resolved: false
  };
  complaints.unshift(item);
  saveComplaints();
  complaintForm.reset();
  complaintMessage.style.color = "#9be7c4";
  complaintMessage.textContent = "Жалоба отправлена — админ увидит её в панели.";
  renderAdminList(); // если открыт
});

clearFormBtn.addEventListener("click", ()=>{
  complaintForm.reset();
  complaintMessage.textContent = "";
});

// ----------------- админ-модал -----------------
adminOpenBtn.addEventListener("click", ()=> {
  adminModal.classList.remove("hidden");
  // если уже логин — показать панель
  const logged = sessionStorage.getItem("daivinaka_admin_logged");
  if(logged === "1"){
    showAdminPanel();
  } else {
    showAdminAuth();
  }
});
adminClose.addEventListener("click", ()=> adminModal.classList.add("hidden"));

function showAdminAuth(){
  adminPanel.classList.add("hidden");
  adminAuth.classList.remove("hidden");
  adminLogoutBtn.classList.add("hidden");
  adminAuthMsg.textContent = "";
}
function showAdminPanel(){
  adminAuth.classList.add("hidden");
  adminPanel.classList.remove("hidden");
  adminLogoutBtn.classList.remove("hidden");
  renderAdminList();
}

// login
adminLoginBtn.addEventListener("click", ()=>{
  const pass = adminPassInput.value;
  if(pass === ADMIN_PASSWORD){
    sessionStorage.setItem("daivinaka_admin_logged","1");
    adminAuthMsg.style.color = "#9be7c4";
    adminAuthMsg.textContent = "Успешно — доступ открыт";
    showAdminPanel();
  } else {
    adminAuthMsg.style.color = "#ffd0d0";
    adminAuthMsg.textContent = "Неверный пароль";
  }
});

// logout
adminLogoutBtn.addEventListener("click", ()=>{
  sessionStorage.removeItem("daivinaka_admin_logged");
  showAdminAuth();
});

// ----------------- отрисовка жалоб в панели -----------------
function renderAdminList(){
  if(!complaintsListEl) return;
  complaintsListEl.innerHTML = "";
  if(complaints.length === 0){
    complaintsListEl.innerHTML = "<p class='muted'>Жалоб нет.</p>";
    return;
  }
  complaints.forEach((c, idx) => {
    const item = document.createElement("div");
    item.className = "complaint-item" + (c.resolved ? " resolved" : "");
    item.innerHTML = `
      <h5>${escapeHtml(c.target)} — жалоба от ${escapeHtml(c.from)}</h5>
      <div class="complaint-meta">${new Date(c.createdAt).toLocaleString()}</div>
      <div>${escapeHtml(c.text)}</div>
      ${c.answer ? `<div style="margin-top:8px;padding:8px;background:#081b15;border-radius:6px"><strong>Ответ:</strong><div>${escapeHtml(c.answer)}</div></div>` : ""}
      <div class="complaint-actions">
        <input class="smallinput" id="answer-${c.id}" placeholder="Твой ответ..." />
        <button class="btn small" data-action="reply" data-id="${c.id}">Ответить</button>
        <button class="btn small outline" data-action="toggleResolved" data-id="${c.id}">${c.resolved ? "Отметить как открыта" : "Пометить решённой"}</button>
        <button class="btn small ghost" data-action="delete" data-id="${c.id}">Удалить</button>
      </div>
    `;
    complaintsListEl.appendChild(item);
  });

  // делегирование действий кнопок
  complaintsListEl.querySelectorAll("button").forEach(btn=>{
    btn.addEventListener("click", (e)=>{
      const id = Number(btn.dataset.id);
      const action = btn.dataset.action;
      const idx = complaints.findIndex(x=>x.id === id);
      if(idx === -1) return;
      if(action === "reply"){
        const input = document.getElementById(`answer-${id}`);
        const text = input.value.trim();
        if(text.length < 1) { alert("Введите ответ"); return; }
        complaints[idx].answer = text;
        complaints[idx].resolved = true;
        saveComplaints();
        renderAdminList();
      } else if(action === "toggleResolved"){
        complaints[idx].resolved = !complaints[idx].resolved;
        saveComplaints();
        renderAdminList();
      } else if(action === "delete"){
        if(confirm("Удалить жалобу?")) {
          complaints.splice(idx,1);
          saveComplaints();
          renderAdminList();
        }
      }
    });
  });
}

// экспорт
exportBtn.addEventListener("click", ()=>{
  const data = JSON.stringify(complaints, null, 2);
  const blob = new Blob([data], {type: "application/json"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "complaints.json";
  a.click();
  URL.revokeObjectURL(url);
});

// clear all
clearAllBtn.addEventListener("click", ()=>{
  if(confirm("Удалить все жалобы?")) {
    complaints = [];
    saveComplaints();
    renderAdminList();
  }
});

// ----------------- helpers -----------------
function escapeHtml(str){
  if(!str) return "";
  return String(str).replace(/[&<>"']/g, function(m){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[m]; });
}

// initial render if admin already logged
if(sessionStorage.getItem("daivinaka_admin_logged") === "1"){
  showAdminPanel();
} else {
  showAdminAuth();
}

const STORAGE_KEY = "personal_library_books_v3";

let books = [];

const formPanel = document.getElementById("formPanel");
const toggleFormBtn = document.getElementById("toggleFormBtn");
const bookForm = document.getElementById("bookForm");
const formTitle = document.getElementById("formTitle");
const submitBtn = document.getElementById("submitBtn");
const cancelBtn = document.getElementById("cancelBtn");

const coverUrlInput = document.getElementById("coverUrl");
const coverFileInput = document.getElementById("coverFileInput");
const coverPreviewImg = document.getElementById("coverPreviewImg");
const coverPlaceholder = document.getElementById("coverPlaceholder");
const clearCoverBtn = document.getElementById("clearCoverBtn");

const searchInput = document.getElementById("searchInput");
const typeFilter = document.getElementById("typeFilter");
const platformFilter = document.getElementById("platformFilter");
const statusFilter = document.getElementById("statusFilter");

const bookList = document.getElementById("bookList");
const bookCountEl = document.getElementById("bookCount");

async function init() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      books = JSON.parse(saved);
    } catch {
      books = [];
    }
  } else {
    try {
      const res = await fetch("./books.json");
      if (res.ok) {
        books = await res.json();
        saveToStorage();
      }
    } catch (err) {
      console.warn("books.json 로드 실패:", err);
    }
  }
  render();
}

function saveToStorage() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
  } catch {
    alert("브라우저 저장 용량이 가득 찼습니다. 표지 이미지 파일 대신 이미지 URL을 사용하거나 JSON 내보내기로 백업해 주세요.");
  }
}

function updateCoverPreview(src) {
  if (src) {
    coverPreviewImg.src = src;
    coverPreviewImg.hidden = false;
    coverPlaceholder.hidden = true;
  } else {
    coverPreviewImg.removeAttribute("src");
    coverPreviewImg.hidden = true;
    coverPlaceholder.hidden = false;
  }
}

coverUrlInput.addEventListener("input", () => {
  updateCoverPreview(coverUrlInput.value.trim());
});

coverPreviewImg.addEventListener("error", () => {
  coverPreviewImg.hidden = true;
  coverPlaceholder.textContent = "이미지 로드 실패";
  coverPlaceholder.hidden = false;
});

coverFileInput.addEventListener("change", e => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = event => {
    const img = new Image();
    img.onload = () => {
      const maxWidth = 360;
      const scale = Math.min(1, maxWidth / img.width);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);

      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      const resizedDataUrl = canvas.toDataURL("image/jpeg", 0.82);
      coverUrlInput.value = resizedDataUrl;
      updateCoverPreview(resizedDataUrl);
    };
    img.src = event.target.result;
  };
  reader.readAsDataURL(file);
  e.target.value = "";
});

clearCoverBtn.addEventListener("click", () => {
  coverUrlInput.value = "";
  coverPlaceholder.textContent = "표지 없음";
  updateCoverPreview("");
});

toggleFormBtn.addEventListener("click", () => {
  if (formPanel.hidden) {
    resetForm();
    formPanel.hidden = false;
  } else {
    formPanel.hidden = true;
  }
});

cancelBtn.addEventListener("click", () => {
  resetForm();
  formPanel.hidden = true;
});

function render() {
  const keyword = searchInput.value.trim().toLowerCase();
  const typeVal = typeFilter.value;
  const platformVal = platformFilter.value;
  const statusVal = statusFilter.value;

  const filtered = books.filter(book => {
    const matchType = typeVal === "ALL" || book.type === typeVal;
    const matchPlatform = platformVal === "ALL" || book.platform === platformVal;
    const matchStatus = statusVal === "ALL" || book.status === statusVal;
    const searchable = [
      book.title,
      book.author,
      book.platform,
      book.lastRead
    ].join(" ").toLowerCase();

    return matchType && matchPlatform && matchStatus && searchable.includes(keyword);
  });

  bookCountEl.textContent = filtered.length;

  if (filtered.length === 0) {
    bookList.innerHTML = `<div class="empty-state">조건에 맞는 작품이 없습니다.</div>`;
    return;
  }

  bookList.innerHTML = filtered.map(book => `
    <article class="book-card">
      <div class="book-cover">
        ${book.cover
          ? `<img src="${escapeHtml(book.cover)}" alt="${escapeHtml(book.title)} 표지" loading="lazy" onerror="this.outerHTML='<span>표지 없음</span>'" />`
          : `<span>표지 없음</span>`}
      </div>

      <div class="book-body">
        <div>
          <div class="badges">
            ${book.type ? `<span class="badge">${escapeHtml(book.type)}</span>` : ""}
            ${book.platform ? `<span class="badge badge-platform">${escapeHtml(book.platform)}</span>` : ""}
            ${book.status ? `<span class="badge badge-status">${escapeHtml(book.status)}</span>` : ""}
            ${book.lastRead ? `<span class="badge-date">최근 열람일 ${escapeHtml(book.lastRead)}</span>` : ""}
          </div>

          <h3 class="book-title">${escapeHtml(book.title)}</h3>
          ${book.author ? `<div class="book-author">${escapeHtml(book.author)}</div>` : ""}
        </div>

        <div class="card-footer">
          <div>
            ${book.url
              ? `<a href="${escapeHtml(book.url)}" target="_blank" rel="noopener noreferrer" class="book-link">${escapeHtml(book.url)}</a>`
              : `<span class="subtitle">링크 없음</span>`}
          </div>
          <div class="card-actions">
            <button type="button" class="btn btn-secondary btn-sm" onclick="editBook('${book.id}')">수정</button>
            <button type="button" class="btn btn-ghost btn-sm" onclick="deleteBook('${book.id}')">삭제</button>
          </div>
        </div>
      </div>
    </article>
  `).join("");
}

bookForm.addEventListener("submit", e => {
  e.preventDefault();

  const existingId = document.getElementById("bookId").value;
  const payload = {
    id: existingId || "book-" + Date.now(),
    title: document.getElementById("title").value.trim(),
    author: document.getElementById("author").value.trim(),
    type: document.getElementById("type").value,
    platform: document.getElementById("platform").value,
    status: document.getElementById("status").value,
    lastRead: document.getElementById("lastRead").value,
    cover: coverUrlInput.value.trim(),
    url: document.getElementById("url").value.trim()
  };

  if (existingId) {
    books = books.map(b => (b.id === existingId ? payload : b));
  } else {
    books.unshift(payload);
  }

  saveToStorage();
  resetForm();
  formPanel.hidden = true;
  render();
});

function editBook(id) {
  const target = books.find(b => b.id === id);
  if (!target) return;

  document.getElementById("bookId").value = target.id;
  document.getElementById("title").value = target.title || "";
  document.getElementById("author").value = target.author || "";
  document.getElementById("type").value = target.type || "웹소설";
  document.getElementById("platform").value = target.platform || "리디";
  document.getElementById("status").value = target.status || "읽는 중";
  document.getElementById("lastRead").value = target.lastRead || "";
  coverUrlInput.value = target.cover || "";
  document.getElementById("url").value = target.url || "";

  coverPlaceholder.textContent = "표지 없음";
  updateCoverPreview(target.cover || "");

  formTitle.textContent = "작품 정보 수정";
  submitBtn.textContent = "수정 완료";
  formPanel.hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function deleteBook(id) {
  if (!confirm("이 작품을 서재에서 삭제할까요?")) return;
  books = books.filter(b => b.id !== id);
  saveToStorage();
  render();
}

function resetForm() {
  bookForm.reset();
  document.getElementById("bookId").value = "";
  coverPlaceholder.textContent = "표지 없음";
  updateCoverPreview("");
  formTitle.textContent = "새 작품 등록";
  submitBtn.textContent = "서재에 저장";
}

document.getElementById("exportBtn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(books, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const today = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `books-backup-${today}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

document.getElementById("importInput").addEventListener("change", e => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = event => {
    try {
      const imported = JSON.parse(event.target.result);
      if (!Array.isArray(imported)) throw new Error();
      books = imported;
      saveToStorage();
      render();
      alert("서재 데이터를 불러왔습니다.");
    } catch {
      alert("올바른 JSON 파일이 아닙니다.");
    }
  };
  reader.readAsText(file);
  e.target.value = "";
});

document.getElementById("resetBtn").addEventListener("click", async () => {
  if (!confirm("브라우저 저장 내역을 지우고 기본 books.json 상태로 되돌릴까요?")) return;
  localStorage.removeItem(STORAGE_KEY);
  await init();
});

[searchInput, typeFilter, platformFilter, statusFilter].forEach(el => {
  el.addEventListener("input", render);
  el.addEventListener("change", render);
});

function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

init();
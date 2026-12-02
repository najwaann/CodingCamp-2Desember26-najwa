/* =============================================
   EXPENSE BUDGET VISUALIZER — app.js
   ============================================= */

// ── Colour palette for categories ──────────────────────────────────────────
const CATEGORY_COLORS = {
  "Food & Drink": "#f97316",
  Transport: "#3b82f6",
  Shopping: "#a855f7",
  Health: "#22c55e",
  Entertainment: "#ec4899",
  Education: "#14b8a6",
  "Bills & Utilities": "#eab308",
  Other: "#94a3b8",
};

function categoryColor(cat) {
  return CATEGORY_COLORS[cat] || "#94a3b8";
}

// ── Local Storage helpers ───────────────────────────────────────────────────
const STORAGE_KEY = "expense_visualizer_v1";
const THEME_KEY = "expense_visualizer_theme";

function loadTransactions() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveTransactions(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

function loadTheme() {
  return localStorage.getItem(THEME_KEY) || "light";
}

function saveTheme(t) {
  localStorage.setItem(THEME_KEY, t);
}

// ── State ───────────────────────────────────────────────────────────────────
let transactions = loadTransactions();
let sortOrder = "date-desc";
let monthFilter = "";

// ── DOM refs ────────────────────────────────────────────────────────────────
const form = document.getElementById("expenseForm");
const nameInput = document.getElementById("expenseName");
const amountInput = document.getElementById("expenseAmount");
const categoryInput = document.getElementById("expenseCategory");
const dateInput = document.getElementById("expenseDate");
const formError = document.getElementById("formError");
const totalExpensesEl = document.getElementById("totalExpenses");
const totalCountEl = document.getElementById("totalCount");
const topCategoryEl = document.getElementById("topCategory");
const transactionList = document.getElementById("transactionList");
const emptyMsg = document.getElementById("emptyMsg");
const sortSelect = document.getElementById("sortSelect");
const monthFilterInput = document.getElementById("monthFilter");
const monthlySummaryEl = document.getElementById("monthlySummary");
const clearAllBtn = document.getElementById("clearAll");
const themeToggle = document.getElementById("themeToggle");
const pieCanvas = document.getElementById("pieChart");
const chartLegend = document.getElementById("chartLegend");

// ── Utilities ───────────────────────────────────────────────────────────────
function formatRp(n) {
  return "Rp " + Number(n).toLocaleString("id-ID");
}

function todayISO() {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

function monthOf(dateStr) {
  // dateStr is YYYY-MM-DD; return YYYY-MM
  return dateStr ? dateStr.slice(0, 7) : "";
}

function formatDate(dateStr) {
  if (!dateStr) return "";
  const [y, m, d] = dateStr.split("-");
  return `${d}/${m}/${y}`;
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// ── Form default date ───────────────────────────────────────────────────────
dateInput.value = todayISO();

// ── Add Expense ─────────────────────────────────────────────────────────────
form.addEventListener("submit", (e) => {
  e.preventDefault();
  formError.textContent = "";

  const name = nameInput.value.trim();
  const amount = parseFloat(amountInput.value);
  const category = categoryInput.value;
  const date = dateInput.value;

  if (!name) {
    formError.textContent = "Please enter a description.";
    return;
  }
  if (!amount || amount <= 0) {
    formError.textContent = "Please enter a valid amount.";
    return;
  }
  if (!category) {
    formError.textContent = "Please select a category.";
    return;
  }
  if (!date) {
    formError.textContent = "Please pick a date.";
    return;
  }

  transactions.push({ id: uid(), name, amount, category, date });
  saveTransactions(transactions);
  renderAll();

  // Reset form (keep date)
  nameInput.value = "";
  amountInput.value = "";
  categoryInput.value = "";
  nameInput.focus();
});

// ── Delete single transaction ────────────────────────────────────────────────
transactionList.addEventListener("click", (e) => {
  const btn = e.target.closest(".btn-delete");
  if (!btn) return;
  const id = btn.dataset.id;
  transactions = transactions.filter((t) => t.id !== id);
  saveTransactions(transactions);
  renderAll();
});

// ── Clear all ───────────────────────────────────────────────────────────────
clearAllBtn.addEventListener("click", () => {
  if (!transactions.length) return;
  if (!confirm("Delete all transactions? This cannot be undone.")) return;
  transactions = [];
  saveTransactions(transactions);
  renderAll();
});

// ── Sort ─────────────────────────────────────────────────────────────────────
sortSelect.addEventListener("change", () => {
  sortOrder = sortSelect.value;
  renderTransactionList();
});

// ── Month filter ─────────────────────────────────────────────────────────────
monthFilterInput.addEventListener("change", () => {
  monthFilter = monthFilterInput.value;
  renderMonthlySummary();
});

// Set default month filter to current month
(function initMonthFilter() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  monthFilter = `${yyyy}-${mm}`;
  monthFilterInput.value = monthFilter;
})();

// ── Dark / Light mode ────────────────────────────────────────────────────────
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  themeToggle.textContent = theme === "dark" ? "☀️ Light Mode" : "🌙 Dark Mode";
}

themeToggle.addEventListener("click", () => {
  const current =
    document.documentElement.getAttribute("data-theme") || "light";
  const next = current === "dark" ? "light" : "dark";
  applyTheme(next);
  saveTheme(next);
  drawPieChart(); // redraw with updated colours
});

// Apply saved theme on load
applyTheme(loadTheme());

// ── Sorted list helper ────────────────────────────────────────────────────────
function getSorted(list) {
  const copy = [...list];
  switch (sortOrder) {
    case "date-desc":
      return copy.sort((a, b) => b.date.localeCompare(a.date));
    case "date-asc":
      return copy.sort((a, b) => a.date.localeCompare(b.date));
    case "amount-desc":
      return copy.sort((a, b) => b.amount - a.amount);
    case "amount-asc":
      return copy.sort((a, b) => a.amount - b.amount);
    case "category-asc":
      return copy.sort((a, b) => a.category.localeCompare(b.category));
    default:
      return copy;
  }
}

// ── Category totals helper ────────────────────────────────────────────────────
function getCategoryTotals(list) {
  const map = {};
  list.forEach((t) => {
    map[t.category] = (map[t.category] || 0) + t.amount;
  });
  return map;
}

// ── Render: summary cards ─────────────────────────────────────────────────────
function renderSummary() {
  const total = transactions.reduce((s, t) => s + t.amount, 0);
  totalExpensesEl.textContent = formatRp(total);
  totalCountEl.textContent = transactions.length;

  if (!transactions.length) {
    topCategoryEl.textContent = "—";
    return;
  }
  const catTotals = getCategoryTotals(transactions);
  const top = Object.entries(catTotals).sort((a, b) => b[1] - a[1])[0];
  topCategoryEl.textContent = top ? top[0] : "—";
}

// ── Render: monthly summary ───────────────────────────────────────────────────
function renderMonthlySummary() {
  const filtered = monthFilter
    ? transactions.filter((t) => monthOf(t.date) === monthFilter)
    : transactions;

  if (!filtered.length) {
    monthlySummaryEl.innerHTML =
      '<p class="empty-msg">No data for selected month.</p>';
    return;
  }

  const catTotals = getCategoryTotals(filtered);
  const catCounts = {};
  filtered.forEach((t) => {
    catCounts[t.category] = (catCounts[t.category] || 0) + 1;
  });

  const monthTotal = filtered.reduce((s, t) => s + t.amount, 0);

  const sorted = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);

  let html = `<div class="month-total-row"><span>Total for ${monthFilter || "all"}</span><span>${formatRp(monthTotal)}</span></div>`;
  sorted.forEach(([cat, amt]) => {
    const color = categoryColor(cat);
    html += `
      <div class="month-category-card">
        <div class="cat-name" style="border-left: 3px solid ${color}; padding-left: 0.5rem;">${cat}</div>
        <div class="cat-amount">${formatRp(amt)}</div>
        <div class="cat-count">${catCounts[cat]} transaction${catCounts[cat] > 1 ? "s" : ""}</div>
      </div>`;
  });

  monthlySummaryEl.innerHTML = html;
}

// ── Render: transaction list ──────────────────────────────────────────────────
function renderTransactionList() {
  const sorted = getSorted(transactions);

  if (!sorted.length) {
    transactionList.innerHTML = "";
    emptyMsg.style.display = "block";
    clearAllBtn.style.display = "none";
    return;
  }

  emptyMsg.style.display = "none";
  clearAllBtn.style.display = "block";

  transactionList.innerHTML = sorted
    .map((t) => {
      const color = categoryColor(t.category);
      return `
      <li class="transaction-item">
        <span class="tx-category-dot" style="background:${color};"></span>
        <div class="tx-info">
          <div class="tx-name" title="${t.name}">${t.name}</div>
          <div class="tx-meta">${t.category} · ${formatDate(t.date)}</div>
        </div>
        <span class="tx-amount">${formatRp(t.amount)}</span>
        <button class="btn-delete" data-id="${t.id}" aria-label="Delete ${t.name}">✕</button>
      </li>`;
    })
    .join("");
}

// ── Render: pie chart (pure Canvas 2D, no external lib) ───────────────────────
function drawPieChart() {
  const ctx = pieCanvas.getContext("2d");
  const size = pieCanvas.width;
  const cx = size / 2;
  const cy = size / 2;
  const radius = size / 2 - 10;

  ctx.clearRect(0, 0, size, size);

  const catTotals = getCategoryTotals(transactions);
  const entries = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((s, [, v]) => s + v, 0);

  chartLegend.innerHTML = "";

  if (!entries.length || total === 0) {
    // Draw placeholder circle
    const isDark =
      document.documentElement.getAttribute("data-theme") === "dark";
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? "#334155" : "#e2e8f0";
    ctx.fill();

    ctx.fillStyle = isDark ? "#94a3b8" : "#a0aec0";
    ctx.font = `bold ${size * 0.09}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("No data", cx, cy);
    return;
  }

  let startAngle = -Math.PI / 2; // start at 12 o'clock

  entries.forEach(([cat, amt]) => {
    const slice = (amt / total) * Math.PI * 2;
    const color = categoryColor(cat);

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, startAngle, startAngle + slice);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();

    // Thin white border between slices
    ctx.strokeStyle =
      document.documentElement.getAttribute("data-theme") === "dark"
        ? "#1e293b"
        : "#fff";
    ctx.lineWidth = 2;
    ctx.stroke();

    startAngle += slice;
  });

  // Donut hole
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.52, 0, Math.PI * 2);
  ctx.fillStyle =
    document.documentElement.getAttribute("data-theme") === "dark"
      ? "#1e293b"
      : "#fff";
  ctx.fill();

  // Centre label
  ctx.fillStyle =
    document.documentElement.getAttribute("data-theme") === "dark"
      ? "#f1f5f9"
      : "#1a202c";
  ctx.font = `bold ${size * 0.08}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(entries.length + " cat.", cx, cy);

  // Legend
  entries.forEach(([cat, amt]) => {
    const pct = ((amt / total) * 100).toFixed(1);
    const li = document.createElement("li");
    li.innerHTML = `
      <span class="legend-dot" style="background:${categoryColor(cat)};"></span>
      <span>${cat}</span>
      <span class="legend-pct">${pct}%</span>`;
    chartLegend.appendChild(li);
  });
}

// ── Master render ─────────────────────────────────────────────────────────────
function renderAll() {
  renderSummary();
  renderMonthlySummary();
  renderTransactionList();
  drawPieChart();
}

// ── Initial render ────────────────────────────────────────────────────────────
renderAll();

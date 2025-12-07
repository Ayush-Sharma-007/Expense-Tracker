// script.js – Smart Finance Tracker Pro

// DOM elements
const balanceEl = document.getElementById("balance");
const totalIncomeEl = document.getElementById("total-income");
const totalExpenseEl = document.getElementById("total-expense");
const quickBalanceEl = document.getElementById("quick-balance");
const transactionCountEl = document.getElementById("transaction-count");
const budgetGoalEl = document.getElementById("budget-goal");
const budgetProgressEl = document.getElementById("budget-progress");
const budgetAlert = document.getElementById("budget-alert");

const incomeForm = document.getElementById("income-form");
const expenseForm = document.getElementById("expense-form");
const incomeText = document.getElementById("income-text");
const incomeCategory = document.getElementById("income-category");
const incomeAmount = document.getElementById("income-amount");
const expenseText = document.getElementById("expense-text");
const expenseCategory = document.getElementById("expense-category");
const expenseAmount = document.getElementById("expense-amount");

const showChartBtn = document.getElementById("show-chart-btn");
const exportBtn = document.getElementById("export-btn");
const filterBtn = document.getElementById("filter-btn");
const categoryFilter = document.getElementById("category-filter");
const clearAllBtn = document.getElementById("clear-all-btn");
const themeToggle = document.getElementById("theme-toggle");
const searchInput = document.getElementById("search-input");

const chartModal = document.getElementById("chart-modal");
const closeChartBtn = document.getElementById("close-chart");
const transactionListEl = document.getElementById("transaction-list");
const ctx = document.getElementById("monthly-chart").getContext("2d");

// State
let transactions = [];
let currentFilter = "all";
let editingTransaction = null;
let monthlyChart = null;
const BUDGET_GOAL = 5000;

// Simple keyword → category helper (uses description text)
const categoryKeywords = {
  salary: "Salary",
  bonus: "Salary",
  freelance: "Freelance",
  contract: "Freelance",
  gig: "Freelance",
  business: "Business",
  profit: "Business",
  sale: "Business",
  invest: "Investment",
  dividend: "Investment",
  grocery: "Food",
  food: "Food",
  restaurant: "Food",
  rent: "Rent",
  taxi: "Transport",
  fuel: "Transport",
  gas: "Transport",
  bus: "Transport",
  uber: "Transport",
  movie: "Entertainment",
  netflix: "Entertainment",
  bill: "Bills",
  electricity: "Bills",
  power: "Bills",
  shopping: "Shopping",
  clothes: "Shopping",
  amazon: "Shopping"
};

// ===== Storage helpers =====
function loadTransactions() {
  const saved = localStorage.getItem("financeTransactions");
  if (!saved) { transactions = []; return; }
  try {
    transactions = JSON.parse(saved);
  } catch {
    transactions = [];
  }
}
function saveTransactions() {
  localStorage.setItem("financeTransactions", JSON.stringify(transactions));
}
function showLoading(show) {
  document.body.classList.toggle("loading", !!show);
}

// ===== AI helper for category (fills category input) =====
function suggestCategoryFromText(text, categoryInput) {
  const lower = text.toLowerCase();
  for (const key in categoryKeywords) {
    if (lower.includes(key)) {
      categoryInput.value = categoryKeywords[key];
      break;
    }
  }
}

// ===== Validation setup =====
function setupValidation() {
  [incomeAmount, expenseAmount].forEach(input => {
    input.addEventListener("input", () => {
      const val = parseFloat(input.value);
      if (input.value && (isNaN(val) || val <= 0)) {
        input.style.borderColor = "#f44336";
      } else if (input.value) {
        input.style.borderColor = "#4caf50";
      } else {
        input.style.borderColor = "";
      }
    });
  });

  incomeText.addEventListener("input", () =>
    suggestCategoryFromText(incomeText.value, incomeCategory)
  );
  expenseText.addEventListener("input", () =>
    suggestCategoryFromText(expenseText.value, expenseCategory)
  );
}

// ===== Core add / edit / delete =====
function addTransaction(type) {
  let text, category, amountInput;

  if (type === "income") {
    text = incomeText.value.trim();
    category = incomeCategory.value.trim();
    amountInput = incomeAmount;
  } else {
    text = expenseText.value.trim();
    category = expenseCategory.value.trim();
    amountInput = expenseAmount;
  }

  const amount = parseFloat(amountInput.value);

  if (!text || !category || isNaN(amount) || amount <= 0) {
    showAlert("Please fill Description, Category, and a valid Amount (> 0)", "warning");
    return;
  }

  showLoading(true);

  if (editingTransaction && editingTransaction.type === type) {
    const idx = transactions.findIndex(t => t.id === editingTransaction.id);
    if (idx !== -1) {
      transactions[idx] = {
        ...editingTransaction,
        text,
        category,
        amount: type === "income" ? amount : -amount
      };
    }
    editingTransaction = null;
  } else {
    const tx = {
      id: Date.now(),
      text,
      category,
      amount: type === "income" ? amount : -amount,
      type,
      date: new Date().toISOString().split("T")[0] // YYYY-MM-DD
    };
    transactions.unshift(tx);
  }

  saveTransactions();

  // Clear form
  if (type === "income") {
    incomeText.value = "";
    incomeCategory.value = "";
    incomeAmount.value = "";
  } else {
    expenseText.value = "";
    expenseCategory.value = "";
    expenseAmount.value = "";
  }

  setTimeout(() => {
    showLoading(false);
    renderTransactions();
    updateSummary();
    populateCategoryFilter();
    showAlert("Transaction saved successfully!", "success");
  }, 300);
}

function editTransaction(id) {
  const tx = transactions.find(t => t.id === id);
  if (!tx) return;
  editingTransaction = tx;

  if (tx.type === "income") {
    incomeText.value = tx.text;
    incomeCategory.value = tx.category;
    incomeAmount.value = Math.abs(tx.amount);
    incomeForm.scrollIntoView({ behavior: "smooth" });
  } else {
    expenseText.value = tx.text;
    expenseCategory.value = tx.category;
    expenseAmount.value = Math.abs(tx.amount);
    expenseForm.scrollIntoView({ behavior: "smooth" });
  }
}

function removeTransaction(id) {
  if (!confirm("Delete this transaction?")) return;
  transactions = transactions.filter(t => t.id !== id);
  saveTransactions();
  renderTransactions();
  updateSummary();
  populateCategoryFilter();
  showAlert("Transaction deleted", "success");
}

// ===== Rendering =====
function renderTransactions() {
  const search = searchInput.value.toLowerCase();
  const filtered = transactions.filter(tx => {
    const matchesFilter = currentFilter === "all" || tx.category === currentFilter;
    const matchesSearch =
      !search ||
      tx.text.toLowerCase().includes(search) ||
      tx.category.toLowerCase().includes(search);
    return matchesFilter && matchesSearch;
  });

  transactionListEl.innerHTML = "";

  filtered.slice(0, 20).forEach(tx => {
    const li = document.createElement("li");
    const amountClass = tx.amount >= 0 ? "amount-income" : "amount-expense";
    li.innerHTML = `
      <div class="transaction-info">
        <div class="transaction-text">${tx.text}</div>
        <div class="transaction-category">${tx.category} • ${tx.date}</div>
      </div>
      <div>
        <span class="transaction-amount ${amountClass}">
          ${tx.amount >= 0 ? "+" : "-"}$${Math.abs(tx.amount).toFixed(2)}
        </span>
        <button class="edit-btn" data-id="${tx.id}" title="Edit">Edit</button>
        <button class="delete-btn" data-id="${tx.id}" title="Delete">Del</button>
      </div>
    `;
    transactionListEl.appendChild(li);
  });

  transactionCountEl.textContent = `${filtered.length} items`;

  transactionListEl.querySelectorAll(".edit-btn").forEach(btn => {
    btn.addEventListener("click", () => editTransaction(Number(btn.dataset.id)));
  });
  transactionListEl.querySelectorAll(".delete-btn").forEach(btn => {
    btn.addEventListener("click", () => removeTransaction(Number(btn.dataset.id)));
  });
}

function updateSummary() {
  let income = 0;
  let expense = 0;
  let currentMonthExpenses = 0;
  const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM

  transactions.forEach(tx => {
    if (tx.amount >= 0) income += tx.amount;
    else {
      const abs = Math.abs(tx.amount);
      expense += abs;
      if (tx.date.startsWith(currentMonth)) currentMonthExpenses += abs;
    }
  });

  const balance = income - expense;
  const budgetPercent = BUDGET_GOAL
    ? Math.min((currentMonthExpenses / BUDGET_GOAL) * 100, 100)
    : 0;

  balanceEl.textContent = `$${balance.toFixed(2)}`;
  totalIncomeEl.textContent = `$${income.toFixed(2)}`;
  totalExpenseEl.textContent = `$${expense.toFixed(2)}`;
  quickBalanceEl.textContent = `$${balance.toFixed(2)}`;

  budgetGoalEl.textContent = `$${BUDGET_GOAL.toLocaleString()}`;
  budgetProgressEl.textContent = `${budgetPercent.toFixed(0)}%`;
  budgetProgressEl.style.color = budgetPercent > 80 ? "#f44336" : "#4caf50";

  if (budgetPercent > 90) {
    showAlert("⚠️ Budget Alert: over 90% of this month's budget is spent!", "warning");
  } else if (budgetPercent > 80) {
    showAlert("📈 Budget Warning: over 80% of this month's budget is spent.", "warning");
  }
}

// ===== Alerts =====
function showAlert(message, type = "success") {
  budgetAlert.textContent = message;
  budgetAlert.className = `alert ${type}`;
  budgetAlert.classList.remove("hidden");
  setTimeout(() => budgetAlert.classList.add("hidden"), 4000);
}

// ===== Category filter & search =====
function populateCategoryFilter() {
  const categories = [...new Set(transactions.map(t => t.category))].sort();
  categoryFilter.innerHTML = `<option value="all">All Categories</option>`;
  categories.forEach(cat => {
    const opt = document.createElement("option");
    opt.value = cat;
    opt.textContent = cat;
    categoryFilter.appendChild(opt);
  });
}
function toggleFilter() {
  const show = categoryFilter.style.display === "none";
  categoryFilter.style.display = show ? "block" : "none";
  filterBtn.textContent = show ? "✅ Filter (on)" : "🔍 Filter";
}
function applyCategoryFilter() {
  currentFilter = categoryFilter.value;
  renderTransactions();
}

// ===== Chart.js monthly bar chart =====
function showChart() {
  const monthly = {};
  transactions.forEach(tx => {
    const month = new Date(tx.date).toLocaleDateString("en-US", {
      month: "short",
      year: "numeric"
    });
    if (!monthly[month]) monthly[month] = { income: 0, expense: 0 };
    if (tx.amount >= 0) monthly[month].income += tx.amount;
    else monthly[month].expense += Math.abs(tx.amount);
  });

  const labels = Object.keys(monthly);
  const incomeData = labels.map(m => monthly[m].income);
  const expenseData = labels.map(m => monthly[m].expense);

  if (monthlyChart) monthlyChart.destroy();

  const computedStyles = getComputedStyle(document.body);
  const textColor = computedStyles.getPropertyValue("--text-secondary") || "#ffffff";

  monthlyChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels,
      datasets: [
        {
          label: "Income",
          data: incomeData,
          backgroundColor: "rgba(76, 175, 80, 0.8)",
          borderColor: "rgba(76, 175, 80, 1)",
          borderWidth: 1
        },
        {
          label: "Expense",
          data: expenseData,
          backgroundColor: "rgba(244, 67, 54, 0.8)",
          borderColor: "rgba(244, 67, 54, 1)",
          borderWidth: 1
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: textColor } }
      },
      scales: {
        x: {
          ticks: { color: textColor },
          grid: { color: "rgba(255,255,255,0.1)" }
        },
        y: {
          beginAtZero: true,
          ticks: { color: textColor },
          grid: { color: "rgba(255,255,255,0.1)" }
        }
      }
    }
  });

  chartModal.style.display = "flex";
}
function closeChart() {
  chartModal.style.display = "none";
  if (monthlyChart) {
    monthlyChart.destroy();
    monthlyChart = null;
  }
}

// ===== CSV export =====
function exportCSV() {
  if (!transactions.length) {
    showAlert("No transactions to export", "warning");
    return;
  }
  const header = "Date,Type,Category,Description,Amount\n";
  const rows = transactions
    .map(
      tx =>
        `${tx.date},${tx.type},${tx.category},"${tx.text.replace(/"/g, '""')}",${tx.amount}`
    )
    .join("\n");
  const blob = new Blob([header + rows], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `finance-tracker-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showAlert("CSV exported successfully!", "success");
}

// ===== Theme toggle =====
function toggleTheme() {
  const current = document.body.getAttribute("data-theme") || "dark";
  const next = current === "dark" ? "light" : "dark";
  document.body.setAttribute("data-theme", next);
  themeToggle.textContent = next === "dark" ? "🌙" : "☀️";
  localStorage.setItem("theme", next);
}

// ===== Clear all =====
function clearAll() {
  if (!confirm("Delete ALL transactions? This cannot be undone.")) return;
  transactions = [];
  editingTransaction = null;
  saveTransactions();
  renderTransactions();
  updateSummary();
  populateCategoryFilter();
  showAlert("All transactions cleared", "success");
}

// ===== Event listeners =====
incomeForm.addEventListener("submit", e => {
  e.preventDefault();
  addTransaction("income");
});
expenseForm.addEventListener("submit", e => {
  e.preventDefault();
  addTransaction("expense");
});
showChartBtn.addEventListener("click", showChart);
closeChartBtn.addEventListener("click", closeChart);
chartModal.addEventListener("click", e => {
  if (e.target === chartModal) closeChart();
});
exportBtn.addEventListener("click", exportCSV);
filterBtn.addEventListener("click", toggleFilter);
categoryFilter.addEventListener("change", applyCategoryFilter);
clearAllBtn.addEventListener("click", clearAll);
searchInput.addEventListener("input", renderTransactions);
themeToggle.addEventListener("click", toggleTheme);
document.addEventListener("keydown", e => {
  if (e.key === "Escape") closeChart();
});

// ===== Init =====
(function init() {
  const savedTheme = localStorage.getItem("theme") || "dark";
  document.body.setAttribute("data-theme", savedTheme);
  themeToggle.textContent = savedTheme === "dark" ? "🌙" : "☀️";

  loadTransactions();
  setupValidation();
  renderTransactions();
  updateSummary();
  populateCategoryFilter();
})();

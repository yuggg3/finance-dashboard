const STORAGE_KEY = 'finance_dashboard_data';

const initialData = {
  role: 'viewer',
  darkMode: false,
  transactions: [
    { id: crypto.randomUUID(), date: '2025-12-10', description: 'Salary payment', category: 'Salary', type: 'income', amount: 4200.0 },
    { id: crypto.randomUUID(), date: '2026-03-05', description: 'Supermarket groceries', category: 'Food', type: 'expense', amount: 134.76 },
    { id: crypto.randomUUID(), date: '2026-03-03', description: 'Uber commute', category: 'Transport', type: 'expense', amount: 19.9 },
    { id: crypto.randomUUID(), date: '2026-02-28', description: 'Gym subscription', category: 'Health', type: 'expense', amount: 42.0 },
    { id: crypto.randomUUID(), date: '2026-02-15', description: 'Freelance project', category: 'Salary', type: 'income', amount: 900.0 },
    { id: crypto.randomUUID(), date: '2026-01-21', description: 'Utility bill', category: 'Utilities', type: 'expense', amount: 118.35 },
    { id: crypto.randomUUID(), date: '2026-01-10', description: 'Cinema night', category: 'Entertainment', type: 'expense', amount: 41.4 },
    { id: crypto.randomUUID(), date: '2026-01-05', description: 'Online shopping', category: 'Shopping', type: 'expense', amount: 97.2 }
  ],
  filter: { text: '', type: 'all', sort: 'date_desc' },
  editingId: null
};

let state = loadState();

const refs = {
  roleSelect: document.getElementById('roleSelect'),
  darkModeToggle: document.getElementById('darkModeToggle'),
  summaryCards: document.getElementById('summaryCards'),
  insightCards: document.getElementById('insightCards'),
  transactionsTableContainer: document.getElementById('transactionsTableContainer'),
  searchInput: document.getElementById('searchInput'),
  typeFilter: document.getElementById('typeFilter'),
  sortSelect: document.getElementById('sortSelect'),
  exportCsvBtn: document.getElementById('exportCsvBtn'),
  addFormPanel: document.getElementById('addFormPanel'),
  transactionForm: document.getElementById('transactionForm'),
  txnDate: document.getElementById('txnDate'),
  txnDesc: document.getElementById('txnDesc'),
  txnCategory: document.getElementById('txnCategory'),
  txnType: document.getElementById('txnType'),
  txnAmount: document.getElementById('txnAmount'),
  saveTxnButton: document.getElementById('saveTxnButton'),
  cancelTxnButton: document.getElementById('cancelTxnButton')
};

let trendChartInstance = null;
let categoryChartInstance = null;

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved || !saved.transactions) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initialData));
      return structuredClone(initialData);
    }
    return { ...initialData, ...saved, transactions: saved.transactions };
  } catch (err) {
    console.error('loadState', err);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initialData));
    return structuredClone(initialData);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function computeSummary(transactions) {
  const res = { balance: 0, income: 0, expense: 0 };
  transactions.forEach((t) => {
    if (t.type === 'income') {
      res.income += t.amount;
      res.balance += t.amount;
    } else {
      res.expense += t.amount;
      res.balance -= t.amount;
    }
  });
  return res;
}

function groupByCategory(transactions) {
  return transactions.reduce((acc, txn) => {
    if (txn.type === 'expense') {
      acc[txn.category] = (acc[txn.category] || 0) + txn.amount;
    }
    return acc;
  }, {});
}

function getMonthlySums(transactions) {
  const range = 12;
  const monthLabels = [];
  const monthMap = new Map();
  const now = new Date();

  for (let i = range - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    monthLabels.push(key);
    monthMap.set(key, { income: 0, expense: 0 });
  }

  transactions.forEach((txn) => {
    const key = txn.date.slice(0, 7);
    if (monthMap.has(key)) {
      monthMap.get(key)[txn.type] += txn.amount;
    }
  });

  return {
    labels: monthLabels,
    income: monthLabels.map((month) => monthMap.get(month).income),
    expense: monthLabels.map((month) => monthMap.get(month).expense)
  };
}

function getFilteredTransactions() {
  const text = state.filter.text.toLowerCase().trim();
  let filtered = [...state.transactions];

  if (state.filter.type !== 'all') {
    filtered = filtered.filter((txn) => txn.type === state.filter.type);
  }

  if (text) {
    filtered = filtered.filter((txn) =>
      txn.description.toLowerCase().includes(text) || txn.category.toLowerCase().includes(text)
    );
  }

  const [by, order] = state.filter.sort.split('_');
  filtered.sort((a, b) => {
    if (by === 'date') {
      return order === 'desc' ? new Date(b.date) - new Date(a.date) : new Date(a.date) - new Date(b.date);
    }
    if (by === 'amount') {
      return order === 'desc' ? b.amount - a.amount : a.amount - b.amount;
    }
    return 0;
  });

  return filtered;
}

function renderSummary() {
  const { balance, income, expense } = computeSummary(state.transactions);
  refs.summaryCards.innerHTML = '';

  const data = [
    { title: 'Total Balance', value: balance, color: 'var(--accent)' },
    { title: 'Income', value: income, color: 'var(--success)' },
    { title: 'Expenses', value: expense, color: 'var(--danger)' }
  ];

  data.forEach((item) => {
    const card = document.createElement('article');
    card.className = 'card summary-card';
    card.innerHTML = `<p>${item.title}</p><strong style="color:${item.color};">$${item.value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>`;
    refs.summaryCards.appendChild(card);
  });
}

function safeDestroyChart(chart) {
  if (chart) chart.destroy();
}

function renderCharts() {
  const trendData = getMonthlySums(state.transactions);
  const categoryData = groupByCategory(state.transactions);
  const categoryNames = Object.keys(categoryData);

  safeDestroyChart(trendChartInstance);
  safeDestroyChart(categoryChartInstance);

  const trendCtx = document.getElementById('trendChart').getContext('2d');
  trendChartInstance = new Chart(trendCtx, {
    type: 'line',
    data: {
      labels: trendData.labels,
      datasets: [
        {
          label: 'Income',
          data: trendData.income,
          borderColor: 'var(--success)',
          backgroundColor: 'rgba(34, 197, 94, 0.25)',
          fill: true,
          tension: 0.3
        },
        {
          label: 'Expense',
          data: trendData.expense,
          borderColor: 'var(--danger)',
          backgroundColor: 'rgba(220, 38, 38, 0.23)',
          fill: true,
          tension: 0.3
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: { grid: { color: 'transparent' } },
        y: { beginAtZero: true }
      }
    }
  });

  const categoryCtx = document.getElementById('categoryChart').getContext('2d');
  categoryChartInstance = new Chart(categoryCtx, {
    type: 'pie',
    data: {
      labels: categoryNames.length ? categoryNames : ['No expenses'],
      datasets: [{
        data: categoryNames.length ? categoryNames.map((name) => categoryData[name]) : [1],
        backgroundColor: ['#60a5fa', '#f97316', '#a855f7', '#14b8a6', '#facc15', '#f43f5e', '#22c55e', '#a3e635'],
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false
    }
  });
}

function renderInsights() {
  const expenses = state.transactions.filter((t) => t.type === 'expense');
  let highestCategory = 'N/A';
  let highestValue = 0;

  if (expenses.length) {
    const catTotals = expenses.reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount;
      return acc;
    }, {});

    highestCategory = Object.entries(catTotals).sort((a, b) => b[1] - a[1])[0][0];
    highestValue = catTotals[highestCategory];
  }

  const monthly = getMonthlySums(state.transactions);
  const lastMonth = monthly.labels.at(-1);
  const prevMonth = monthly.labels.at(-2);
  const lastExpense = monthly.expense.at(-1) ?? 0;
  const prevExpense = monthly.expense.at(-2) ?? 0;

  const change = prevExpense ? ((lastExpense - prevExpense) / prevExpense) * 100 : 0;

  const insights = [
    { title: 'Highest Spending Category', value: `${highestCategory} ($${highestValue.toFixed(2)})` },
    { title: 'Month-over-month expense', value: `${change.toFixed(1)}% ${(change >= 0 ? '▲' : '▼')}` },
    { title: 'Total transactions', value: state.transactions.length }
  ];

  refs.insightCards.innerHTML = '';

  insights.forEach((insight) => {
    const entry = document.createElement('article');
    entry.className = 'insight-item';
    entry.innerHTML = `<strong>${insight.value}</strong><p>${insight.title}</p>`;
    refs.insightCards.appendChild(entry);
  });
}

function renderTransactions() {
  const filtered = getFilteredTransactions();
  const container = refs.transactionsTableContainer;

  if (!filtered.length) {
    container.innerHTML = '<div class="card"><p>No transactions match current filter/search.</p></div>';
    return;
  }

  const rows = filtered.map((txn) => {
    const colorClass = txn.type === 'income' ? 'income' : 'expense';
    const actions = state.role === 'admin'
      ? `<button data-id="${txn.id}" class="editBtn">Edit</button> <button data-id="${txn.id}" class="deleteBtn">Delete</button>`
      : '—';

    const amount = txn.type === 'expense' ? `-$${txn.amount.toFixed(2)}` : `+$${txn.amount.toFixed(2)}`;

    return `<tr>
      <td>${txn.date}</td>
      <td>${txn.description}</td>
      <td>${txn.category}</td>
      <td class="${colorClass}">${amount}</td>
      <td>${txn.type}</td>
      <td>${actions}</td>
    </tr>`;
  }).join('');

  container.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Date</th><th>Description</th><th>Category</th><th>Amount</th><th>Type</th><th>Actions</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;

  container.querySelectorAll('.editBtn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.id;
      startEditTransaction(id);
    });
  });

  container.querySelectorAll('.deleteBtn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.id;
      if (confirm('Delete transaction?')) {
        state.transactions = state.transactions.filter((t) => t.id !== id);
        saveState();
        renderApp();
      }
    });
  });
}

function updateRoleUI() {
  if (state.role === 'admin') {
    refs.addFormPanel.classList.remove('hidden');
  } else {
    refs.addFormPanel.classList.add('hidden');
    state.editingId = null;
  }
}

function startEditTransaction(id) {
  if (state.role !== 'admin') return;
  const txn = state.transactions.find((t) => t.id === id);
  if (!txn) return;

  state.editingId = id;
  refs.txnDate.value = txn.date;
  refs.txnDesc.value = txn.description;
  refs.txnCategory.value = txn.category;
  refs.txnType.value = txn.type;
  refs.txnAmount.value = txn.amount;
  refs.saveTxnButton.textContent = 'Update Transaction';
  refs.addFormPanel.classList.remove('hidden');
}

function resetForm() {
  state.editingId = null;
  refs.transactionForm.reset();
  refs.saveTxnButton.textContent = 'Save';
}

function exportCSV() {
  const rows = getFilteredTransactions();
  if (!rows.length) {
    alert('No transactions to export.');
    return;
  }

  const csv = [
    ['date', 'description', 'category', 'type', 'amount'],
    ...rows.map((t) => [t.date, t.description, t.category, t.type, t.amount])
  ]
    .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');

  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const link = Object.assign(document.createElement('a'), { href: url, download: 'transactions.csv' });
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function renderApp() {
  document.body.classList.toggle('dark', state.darkMode);
  refs.roleSelect.value = state.role;
  refs.darkModeToggle.checked = state.darkMode;
  updateRoleUI();
  renderSummary();
  renderCharts();
  renderInsights();
  renderTransactions();
}

function initEvents() {
  refs.roleSelect.addEventListener('change', (e) => {
    state.role = e.target.value;
    saveState();
    renderApp();
  });

  refs.darkModeToggle.addEventListener('change', (e) => {
    state.darkMode = e.target.checked;
    saveState();
    renderApp();
  });

  refs.searchInput.addEventListener('input', (e) => {
    state.filter.text = e.target.value;
    renderTransactions();
  });

  refs.typeFilter.addEventListener('change', (e) => {
    state.filter.type = e.target.value;
    renderTransactions();
  });

  refs.sortSelect.addEventListener('change', (e) => {
    state.filter.sort = e.target.value;
    renderTransactions();
  });

  refs.exportCsvBtn.addEventListener('click', exportCSV);

  refs.transactionForm.addEventListener('submit', (e) => {
    e.preventDefault();

    if (!state.role === 'admin') {
      return;
    }

    const newTxn = {
      id: state.editingId || crypto.randomUUID(),
      date: refs.txnDate.value,
      description: refs.txnDesc.value.trim(),
      category: refs.txnCategory.value,
      type: refs.txnType.value,
      amount: Number(refs.txnAmount.value)
    };

    if (state.editingId) {
      state.transactions = state.transactions.map((t) => (t.id === state.editingId ? newTxn : t));
    } else {
      state.transactions.push(newTxn);
    }

    saveState();
    resetForm();
    renderApp();
  });

  refs.cancelTxnButton.addEventListener('click', (e) => {
    e.preventDefault();
    resetForm();
    if (state.role !== 'admin') {
      refs.addFormPanel.classList.add('hidden');
    }
  });
}

initEvents();
renderApp();

const STORAGE_KEY = "duka_la_bidhaa_v1";

function todayISO() {
  return new Date().toISOString().split("T")[0];
}

const defaultState = {
  settings: {
    shopName: "Duka la Bidhaa",
    lowStockThreshold: 10
  },
  inventory: [
    { id: 1, name: "Mchele (Rice) - 1kg", category: "Groceries", buyPrice: 140, sellPrice: 180, stock: 42 },
    { id: 2, name: "Cooking Oil (2L)", category: "Groceries", buyPrice: 520, sellPrice: 640, stock: 8 },
    { id: 3, name: "Bar Soap (Blue)", category: "Household", buyPrice: 125, sellPrice: 160, stock: 3 },
    { id: 4, name: "Unga wa Dola (2kg)", category: "Groceries", buyPrice: 155, sellPrice: 190, stock: 56 },
    { id: 5, name: "Soda 500ml", category: "Drinks", buyPrice: 55, sellPrice: 70, stock: 24 }
  ],
  sales: [
    { id: 101, date: todayISO(), itemName: "Mchele (Rice) - 1kg", qty: 5, total: 900, profit: 200, method: "M-Pesa", ref: "SBL4829K" },
    { id: 102, date: todayISO(), itemName: "Unga wa Dola (2kg)", qty: 4, total: 760, profit: 140, method: "Cash", ref: "" }
  ],
  deni: [
    { id: 201, customer: "Mama Njeri", phone: "0712345678", amount: 2450, note: "Unga, Sugar, Cooking oil", status: "pending", date: todayISO() },
    { id: 202, customer: "Josphat K.", phone: "0722000111", amount: 3100, note: "Monthly groceries", status: "pending", date: todayISO() }
  ],
  expenses: [
    { id: 301, title: "Electricity Tokens", amount: 1000, date: todayISO() },
    { id: 302, title: "Boda Boda Delivery", amount: 300, date: todayISO() }
  ]
};

let state = loadState();
let currentCategory = "All";

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return JSON.parse(JSON.stringify(defaultState));
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function formatKSh(num) {
  return "KSh " + Number(num || 0).toLocaleString();
}

// Navigation
function switchScreen(screenId, btnEl) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.getElementById(screenId).classList.add("active");

  document.querySelectorAll(".nav-item").forEach(b => b.classList.remove("active"));
  if (btnEl) btnEl.classList.add("active");

  renderAll();
}

// Modals
function openModal(id) {
  document.getElementById(id).classList.add("open");
}
function closeModal(id) {
  document.getElementById(id).classList.remove("open");
}

// Dashboard Rendering
function renderDashboard() {
  document.getElementById("shopTitle").textContent = state.settings.shopName;
  document.getElementById("settingShopName").value = state.settings.shopName;
  document.getElementById("settingLowStock").value = state.settings.lowStockThreshold;

  const today = todayISO();
  const todaySales = state.sales.filter(s => s.date === today);

  const totalRev = todaySales.reduce((acc, s) => acc + s.total, 0);
  const totalProfit = todaySales.reduce((acc, s) => acc + s.profit, 0);
  const mpesaTotal = todaySales.filter(s => s.method === "M-Pesa").reduce((acc, s) => acc + s.total, 0);
  const cashTotal = todaySales.filter(s => s.method === "Cash").reduce((acc, s) => acc + s.total, 0);
  const margin = totalRev > 0 ? Math.round((totalProfit / totalRev) * 100) : 0;

  document.getElementById("dashDailySales").textContent = formatKSh(totalRev);
  document.getElementById("dashDailyProfit").textContent = formatKSh(totalProfit);
  document.getElementById("dashMarginBadge").textContent = margin + "% Margin";
  document.getElementById("dashMpesa").textContent = formatKSh(mpesaTotal);
  document.getElementById("dashCash").textContent = formatKSh(cashTotal);
  document.getElementById("dashTxns").textContent = todaySales.length;

  renderSalesChart();
  renderRecentSales();
}

function renderSalesChart() {
  const chart = document.getElementById("salesChart");
  chart.innerHTML = "";

  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const iso = d.toISOString().split("T")[0];
    const label = d.toLocaleDateString("en-KE", { weekday: "short" });
    const sum = state.sales.filter(s => s.date === iso).reduce((a, b) => a + b.total, 0);
    days.push({ label, sum });
  }

  const maxVal = Math.max(...days.map(d => d.sum), 1000);

  days.forEach(day => {
    const pct = Math.max(8, Math.round((day.sum / maxVal) * 100));
    const col = document.createElement("div");
    col.className = "bar-col";
    col.innerHTML = `
      <div class="bar-fill" style="height:${pct}%;" title="${formatKSh(day.sum)}"></div>
      <div class="bar-label">${day.label}</div>
    `;
    chart.appendChild(col);
  });
}

function renderRecentSales() {
  const list = document.getElementById("recentSalesList");
  list.innerHTML = "";
  const recent = [...state.sales].reverse().slice(0, 8);

  if (recent.length === 0) {
    list.innerHTML = `<li class="muted-text">No sales recorded yet.</li>`;
    return;
  }

  recent.forEach(sale => {
    const li = document.createElement("li");
    li.innerHTML = `
      <div>
        <strong>${sale.itemName}</strong> (x${sale.qty})
        <div class="item-meta">${sale.method}${sale.ref ? " • Ref: " + sale.ref : ""} • ${sale.date}</div>
      </div>
      <strong>${formatKSh(sale.total)}</strong>
    `;
    list.appendChild(li);
  });
}

// New Sale Flow
function openNewSaleModal() {
  const select = document.getElementById("saleProductSelect");
  select.innerHTML = "";
  state.inventory.forEach(item => {
    const opt = document.createElement("option");
    opt.value = item.id;
    opt.textContent = `${item.name} — ${formatKSh(item.sellPrice)} (${item.stock} left)`;
    select.appendChild(opt);
  });
  document.getElementById("saleQty").value = 1;
  document.getElementById("saleMpesaRef").value = "";
  document.getElementById("saleCustomerName").value = "";
  toggleSaleCustomerField();
  updateSalePricePreview();
  openModal("modal-sale");
}

function toggleSaleCustomerField() {
  const method = document.getElementById("salePaymentMethod").value;
  document.getElementById("saleCustomerGroup").style.display = method === "Deni" ? "block" : "none";
  document.getElementById("saleMpesaRefGroup").style.display = method === "M-Pesa" ? "block" : "none";
}

function updateSalePricePreview() {
  const itemId = Number(document.getElementById("saleProductSelect").value);
  const qty = Math.max(1, Number(document.getElementById("saleQty").value || 1));
  const item = state.inventory.find(i => i.id === itemId);
  const total = item ? item.sellPrice * qty : 0;
  document.getElementById("saleTotalPreview").textContent = formatKSh(total);
}

function submitNewSale() {
  const itemId = Number(document.getElementById("saleProductSelect").value);
  const qty = Math.max(1, Number(document.getElementById("saleQty").value || 1));
  const method = document.getElementById("salePaymentMethod").value;
  const ref = document.getElementById("saleMpesaRef").value.trim();
  const customerName = document.getElementById("saleCustomerName").value.trim();

  const item = state.inventory.find(i => i.id === itemId);
  if (!item) return alert("Please select a product.");
  if (item.stock < qty) return alert(`Only ${item.stock} in stock!`);

  if (method === "Deni" && !customerName) {
    return alert("Enter the customer's name for Deni.");
  }

  item.stock -= qty;
  const total = item.sellPrice * qty;
  const profit = (item.sellPrice - item.buyPrice) * qty;

  state.sales.push({
    id: Date.now(),
    date: todayISO(),
    itemName: item.name,
    qty,
    total,
    profit,
    method,
    ref
  });

  if (method === "Deni") {
    state.deni.push({
      id: Date.now() + 1,
      customer: customerName,
      phone: "",
      amount: total,
      note: `${item.name} (x${qty})`,
      status: "pending",
      date: todayISO()
    });
  }

  saveState();
  closeModal("modal-sale");
  renderAll();
}

// Inventory
function setCategoryFilter(cat, btn) {
  currentCategory = cat;
  document.querySelectorAll(".pill").forEach(p => p.classList.remove("active"));
  if (btn) btn.classList.add("active");
  renderInventory();
}

function renderInventory() {
  const query = (document.getElementById("inventorySearch").value || "").toLowerCase();
  const threshold = Number(state.settings.lowStockThreshold || 10);
  const container = document.getElementById("inventoryList");
  container.innerHTML = "";

  const filtered = state.inventory.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(query);
    if (!matchesSearch) return false;
    if (currentCategory === "All") return true;
    if (currentCategory === "Low Stock") return item.stock <= threshold;
    return item.category === currentCategory;
  });

  if (filtered.length === 0) {
    container.innerHTML = `<div class="card muted-text">No matching products found.</div>`;
    return;
  }

  filtered.forEach(item => {
    let badge = "";
    if (item.stock === 0) {
      badge = `<div class="badge-out">Out of Stock</div>`;
    } else if (item.stock <= threshold) {
      badge = `<div class="badge-warn">Low Stock (${item.stock} remaining)</div>`;
    }

    const div = document.createElement("div");
    div.className = "item-card";
    div.innerHTML = `
      <div>
        <div class="item-title">${item.name}</div>
        <div class="item-meta">Stock: <strong>${item.stock} pcs</strong> • Sell: ${formatKSh(item.sellPrice)}</div>
        ${badge}
      </div>
      <div class="stock-controls">
        <button class="qty-btn" onclick="adjustStock(${item.id}, -1)">-</button>
        <button class="qty-btn" onclick="adjustStock(${item.id}, 1)">+</button>
        <button class="btn-text" onclick="openEditItemModal(${item.id})">Edit</button>
      </div>
    `;
    container.appendChild(div);
  });
}

function adjustStock(id, delta) {
  const item = state.inventory.find(i => i.id === id);
  if (!item) return;
  item.stock = Math.max(0, item.stock + delta);
  saveState();
  renderInventory();
}

function openAddItemModal() {
  document.getElementById("itemModalTitle").textContent = "Add Product";
  document.getElementById("editItemId").value = "";
  document.getElementById("itemName").value = "";
  document.getElementById("itemCategory").value = "Groceries";
  document.getElementById("itemBuyPrice").value = "";
  document.getElementById("itemSellPrice").value = "";
  document.getElementById("itemStock").value = "";
  openModal("modal-item");
}

function openEditItemModal(id) {
  const item = state.inventory.find(i => i.id === id);
  if (!item) return;
  document.getElementById("itemModalTitle").textContent = "Edit Product";
  document.getElementById("editItemId").value = item.id;
  document.getElementById("itemName").value = item.name;
  document.getElementById("itemCategory").value = item.category;
  document.getElementById("itemBuyPrice").value = item.buyPrice;
  document.getElementById("itemSellPrice").value = item.sellPrice;
  document.getElementById("itemStock").value = item.stock;
  openModal("modal-item");
}

function saveInventoryItem() {
  const editId = document.getElementById("editItemId").value;
  const name = document.getElementById("itemName").value.trim();
  const category = document.getElementById("itemCategory").value;
  const buyPrice = Number(document.getElementById("itemBuyPrice").value || 0);
  const sellPrice = Number(document.getElementById("itemSellPrice").value || 0);
  const stock = Number(document.getElementById("itemStock").value || 0);

  if (!name || sellPrice <= 0) return alert("Enter a valid product name and selling price.");

  if (editId) {
    const item = state.inventory.find(i => i.id === Number(editId));
    if (item) {
      item.name = name;
      item.category = category;
      item.buyPrice = buyPrice;
      item.sellPrice = sellPrice;
      item.stock = stock;
    }
  } else {
    state.inventory.push({
      id: Date.now(),
      name,
      category,
      buyPrice,
      sellPrice,
      stock
    });
  }

  saveState();
  closeModal("modal-item");
  renderInventory();
}

// Deni & Expenses
function switchDeniTab(tab) {
  document.getElementById("tabDeniBtn").classList.toggle("active", tab === "deni");
  document.getElementById("tabExpenseBtn").classList.toggle("active", tab === "expenses");
  document.getElementById("subview-deni").style.display = tab === "deni" ? "block" : "none";
  document.getElementById("subview-expenses").style.display = tab === "expenses" ? "block" : "none";
}

function renderDeniAndExpenses() {
  const pendingDeni = state.deni.filter(d => d.status === "pending");
  const totalDeni = pendingDeni.reduce((acc, d) => acc + d.amount, 0);

  const today = todayISO();
  const todayExpenses = state.expenses
    .filter(e => e.date === today)
    .reduce((acc, e) => acc + e.amount, 0);

  document.getElementById("totalDeniAmount").textContent = formatKSh(totalDeni);
  document.getElementById("todayExpenseAmount").textContent = formatKSh(todayExpenses);

  const deniList = document.getElementById("deniList");
  deniList.innerHTML = "";
  if (state.deni.length === 0) {
    deniList.innerHTML = `<div class="card muted-text">No customer credit records.</div>`;
  } else {
    [...state.deni].reverse().forEach(d => {
      const card = document.createElement("div");
      card.className = "item-card";
      card.innerHTML = `
        <div>
          <div class="item-title">${d.customer}</div>
          <div class="item-meta">Balance: <strong>${formatKSh(d.amount)}</strong> • ${d.note || "Shop credit"}</div>
          <div class="item-meta">${d.date} • ${d.status === "paid" ? "✅ Paid" : "⏳ Pending"}</div>
        </div>
        <div>
          ${d.status === "pending"
            ? `<button class="btn-primary btn-sm" onclick="markDeniPaid(${d.id})">Mark Paid</button>`
            : `<span class="pill-green">Cleared</span>`}
        </div>
      `;
      deniList.appendChild(card);
    });
  }

  const expList = document.getElementById("expenseList");
  expList.innerHTML = "";
  if (state.expenses.length === 0) {
    expList.innerHTML = `<div class="card muted-text">No expenses recorded.</div>`;
  } else {
    [...state.expenses].reverse().forEach(e => {
      const card = document.createElement("div");
      card.className = "item-card";
      card.innerHTML = `
        <div>
          <div class="item-title">${e.title}</div>
          <div class="item-meta">${e.date}</div>
        </div>
        <strong class="text-red">-${formatKSh(e.amount)}</strong>
      `;
      expList.appendChild(card);
    });
  }
}

function addDeniRecord() {
  const customer = document.getElementById("deniCustomer").value.trim();
  const phone = document.getElementById("deniPhone").value.trim();
  const amount = Number(document.getElementById("deniAmount").value || 0);
  const note = document.getElementById("deniNote").value.trim();

  if (!customer || amount <= 0) return alert("Enter customer name and valid amount.");

  state.deni.push({
    id: Date.now(),
    customer,
    phone,
    amount,
    note,
    status: "pending",
    date: todayISO()
  });

  document.getElementById("deniCustomer").value = "";
  document.getElementById("deniPhone").value = "";
  document.getElementById("deniAmount").value = "";
  document.getElementById("deniNote").value = "";

  saveState();
  closeModal("modal-deni");
  renderDeniAndExpenses();
}

function markDeniPaid(id) {
  const rec = state.deni.find(d => d.id === id);
  if (!rec) return;
  rec.status = "paid";
  state.sales.push({
    id: Date.now(),
    date: todayISO(),
    itemName: `Deni Payment (${rec.customer})`,
    qty: 1,
    total: rec.amount,
    profit: 0,
    method: "M-Pesa",
    ref: "DENI-SETTLED"
  });
  saveState();
  renderAll();
}

function addExpenseRecord() {
  const title = document.getElementById("expenseTitle").value.trim();
  const amount = Number(document.getElementById("expenseAmount").value || 0);
  if (!title || amount <= 0) return alert("Enter expense description and amount.");

  state.expenses.push({
    id: Date.now(),
    title,
    amount,
    date: todayISO()
  });

  document.getElementById("expenseTitle").value = "";
  document.getElementById("expenseAmount").value = "";

  saveState();
  closeModal("modal-expense");
  renderDeniAndExpenses();
}

// Settings & Backup
function saveSettings() {
  const name = document.getElementById("settingShopName").value.trim() || "Duka la Bidhaa";
  const threshold = Math.max(1, Number(document.getElementById("settingLowStock").value || 10));
  state.settings.shopName = name;
  state.settings.lowStockThreshold = threshold;
  saveState();
  renderAll();
  alert("Settings saved!");
}

function exportBackup() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `duka-backup-${todayISO()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function resetDemoData() {
  if (!confirm("Reset all records back to demo data?")) return;
  state = JSON.parse(JSON.stringify(defaultState));
  saveState();
  renderAll();
}

function renderAll() {
  renderDashboard();
  renderInventory();
  renderDeniAndExpenses();
}

renderAll();

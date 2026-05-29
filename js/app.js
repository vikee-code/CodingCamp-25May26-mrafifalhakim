// Memuat data transaksi dan kategori dari Local Storage browser
let transactions = JSON.parse(localStorage.getItem('transactions')) || [];

// Validasi & pengaman data Local Storage untuk kategori kustom
let customCategories = JSON.parse(localStorage.getItem('customCategories'));
if (!customCategories || !Array.isArray(customCategories) || customCategories.length === 0) {
    customCategories = ['Food', 'Transport', 'Fun'];
}

// Get semua elemen DOM UI
const form = document.getElementById('expense-form');
const list = document.getElementById('transaction-list');
const balanceDisplay = document.getElementById('total-balance');
const monthlyDisplay = document.getElementById('monthly-total');
const categorySelect = document.getElementById('item-category');
const sortOptions = document.getElementById('sort-options');
const newCategoryInput = document.getElementById('new-category-name');
const addCategoryBtn = document.getElementById('add-category-btn');

let expenseChart;

// Atur tanggal otomatis form ke hari ini secara default
document.getElementById('item-date').valueAsDate = new Date();

// Render list kategori pada komponen dropdown select HTML & list tab Edit
function renderCategories() {
    categorySelect.innerHTML = '<option value="">Select Category</option>';
    const editList = document.getElementById('manage-category-list');
    if (editList) editList.innerHTML = '';

    customCategories.forEach((cat, index) => {
        const option = document.createElement('option');
        option.value = cat;
        option.innerText = cat;
        categorySelect.appendChild(option);

        if (editList) {
            const li = document.createElement('li');
            li.innerHTML = `
                <span>${cat}</span>
                <button type="button" class="cat-delete-btn" onclick="deleteCategory(${index})">Remove</button>
            `;
            editList.appendChild(li);
        }
    });
}

// Buat kalkulasi data, sort, dan update UI teks
function updateUI() {
    list.innerHTML = '';
    let total = 0;
    let monthlyTotal = 0;
    
    let chartData = {};
    customCategories.forEach(cat => chartData[cat] = 0);

    const currentMonthYear = new Date().toISOString().slice(0, 7);

    let sortedTransactions = [...transactions];
    const sortBy = sortOptions.value;
    
    if (sortBy === 'amount-asc') {
        sortedTransactions.sort((a, b) => a.amount - b.amount);
    } else if (sortBy === 'amount-desc') {
        sortedTransactions.sort((a, b) => b.amount - a.amount);
    } else if (sortBy === 'category') {
        sortedTransactions.sort((a, b) => a.category.localeCompare(b.category));
    } else {
        sortedTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));
    }

    sortedTransactions.forEach((t) => {
        total += parseFloat(t.amount);
        
        if (t.date && t.date.startsWith(currentMonthYear)) {
            monthlyTotal += parseFloat(t.amount);
        }

        if (chartData[t.category] !== undefined) {
            chartData[t.category] += parseFloat(t.amount);
        }

        const originalIndex = transactions.findIndex(item => item === t);

        const li = document.createElement('li');
        li.innerHTML = `
            <div class="tx-info">
                <span class="tx-title">${t.name}</span>
                <span class="tx-amount">Rp ${t.amount.toLocaleString()}</span>
                <span class="tx-meta">${t.category} • ${t.date || ''}</span>
            </div>
            <button class="delete-btn" onclick="deleteItem(${originalIndex})">Delete</button>
        `;
        list.appendChild(li);
    });

    balanceDisplay.innerText = `Rp ${total.toLocaleString()}`;
    monthlyDisplay.innerText = `Bulan Ini: Rp ${monthlyTotal.toLocaleString()}`;
    
    localStorage.setItem('transactions', JSON.stringify(transactions));
    localStorage.setItem('customCategories', JSON.stringify(customCategories));
    
    updateChart(chartData);
}

// Handler event submit form untuk simpa data transaksi baru
form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('item-name').value;
    
    // REFINEMENT FIX: Membersihkan karakter titik (.) sebelum data disimpan numerik
    const rawAmount = document.getElementById('item-amount').value.replace(/\./g, ""); 
    const category = document.getElementById('item-category').value;
    const date = document.getElementById('item-date').value;

    if(name && rawAmount && category && date) {
        transactions.push({ name, amount: parseFloat(rawAmount), category, date });
        form.reset();
        document.getElementById('item-date').valueAsDate = new Date();
        updateUI();
    }
});

addCategoryBtn.addEventListener('click', () => {
    const newCat = newCategoryInput.value.trim();
    if (newCat && !customCategories.includes(newCat)) {
        customCategories.push(newCat);
        newCategoryInput.value = '';
        renderCategories();
        updateUI();
    }
});

sortOptions.addEventListener('change', updateUI);

function deleteItem(index) {
    transactions.splice(index, 1);
    updateUI();
}

// =======================================================
// LOGIC TAB & DELETION CATEGORY
// =======================================================
function switchCategoryTab(clickedElement, tabId) {
    const tabs = document.querySelectorAll('.tab-btn');
    const panes = document.querySelectorAll('.tab-pane');
    tabs.forEach(btn => btn.classList.remove('active'));
    panes.forEach(pane => pane.classList.remove('active'));
    clickedElement.classList.add('active');
    const targetPane = document.getElementById(tabId);
    if (targetPane) {
        targetPane.classList.add('active');
    }
}

function deleteCategory(index) {
    const categoryName = customCategories[index];
    const isCategoryUsed = transactions.some(t => t.category === categoryName);
    if (isCategoryUsed) {
        alert(`Kategori "${categoryName}" tidak bisa dihapus karena masih digunakan dalam riwayat transaksi Anda.`);
        return;
    }
    if (customCategories.length <= 1) {
        alert("Aplikasi membutuhkan minimal 1 kategori aktif.");
        return;
    }
    customCategories.splice(index, 1);
    localStorage.setItem('customCategories', JSON.stringify(customCategories));
    renderCategories();
    updateUI();
}

// =======================================================
// REFINEMENT NEW FEATURE: REAL-TIME THOUSAND SEPARATOR
// =======================================================
function formatNumberString(value) {
    const cleanValue = value.replace(/\D/g, ""); 
    if (!cleanValue) return "";
    return parseInt(cleanValue, 10).toLocaleString("id-ID");
}

document.getElementById('item-amount').addEventListener('input', (e) => {
    const start = e.target.selectionStart;
    const previousLength = e.target.value.length;
    
    const formattedValue = formatNumberString(e.target.value);
    e.target.value = formattedValue;
    
    const currentLength = formattedValue.length;
    e.target.setSelectionRange(start + (currentLength - previousLength), start + (currentLength - previousLength));
});

// Initialize load component pertama kali pas web dibuka
renderCategories();
updateUI();
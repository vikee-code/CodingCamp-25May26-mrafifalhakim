// Memuat data transaksi dan kategori dari Local Storage
let transactions = JSON.parse(localStorage.getItem('transactions')) || [];
let customCategories = JSON.parse(localStorage.getItem('customCategories')) || ['Food', 'Transport', 'Fun'];

const form = document.getElementById('expense-form');
const list = document.getElementById('transaction-list');
const balanceDisplay = document.getElementById('total-balance');
const monthlyDisplay = document.getElementById('monthly-total');
const categorySelect = document.getElementById('item-category');
const sortOptions = document.getElementById('sort-options');

// Elemen Kategori Kustom
const newCategoryInput = document.getElementById('new-category-name');
const addCategoryBtn = document.getElementById('add-category-btn');

let expenseChart;

// Atur tanggal default form ke hari ini
document.getElementById('item-date').valueAsDate = new Date();

// Fungsi untuk memperbarui pilihan kategori di UI dropdown
function renderCategories() {
    // Sembunyikan opsi bawaan, sisakan opsi pertama ("Select Category")
    categorySelect.innerHTML = '<option value="">Select Category</option>';
    customCategories.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat;
        option.innerText = cat;
        categorySelect.appendChild(option);
    });
}

// Fungsi utama memperbarui antarmuka aplikasi
function updateUI() {
    list.innerHTML = '';
    let total = 0;
    let monthlyTotal = 0;
    
    // Inisialisasi objek chart dinamis berdasarkan daftar kategori aktif
    let chartData = {};
    customCategories.forEach(cat => chartData[cat] = 0);

    const currentMonthYear = new Date().toISOString().slice(0, 7); // Format: YYYY-MM

    // Lakukan pengurutan (Sorting) data sebelum ditampilkan
    let sortedTransactions = [...transactions];
    const sortBy = sortOptions.value;
    
    if (sortBy === 'amount-asc') {
        sortedTransactions.sort((a, b) => a.amount - b.amount);
    } else if (sortBy === 'amount-desc') {
        sortedTransactions.sort((a, b) => b.amount - a.amount);
    } else if (sortBy === 'category') {
        sortedTransactions.sort((a, b) => a.category.localeCompare(b.category));
    } else {
        // default: date-desc (Terbaru)
        sortedTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));
    }

    // Kalkulasi data saldo dan grafik
    sortedTransactions.forEach((t) => {
        total += parseFloat(t.amount);
        
        // Hitung ringkasan bulanan (Monthly Summary)
        if (t.date && t.date.startsWith(currentMonthYear)) {
            monthlyTotal += parseFloat(t.amount);
        }

        if (chartData[t.category] !== undefined) {
            chartData[t.category] += parseFloat(t.amount);
        }

        // Cari index asli untuk fungsi hapus data
        const originalIndex = transactions.findIndex(item => item === t);

        const li = document.createElement('li');
        li.innerHTML = `
            <span><strong>${t.name}</strong> (${t.category})<br><small style="color:#777">${t.date || ''}</small></span>
            <span>Rp ${t.amount.toLocaleString()} <button class="delete-btn" onclick="deleteItem(${originalIndex})">X</button></span>
        `;
        list.appendChild(li);
    });

    balanceDisplay.innerText = `Rp ${total.toLocaleString()}`;
    monthlyDisplay.innerText = `Bulan Ini: Rp ${monthlyTotal.toLocaleString()}`;
    
    localStorage.setItem('transactions', JSON.stringify(transactions));
    localStorage.setItem('customCategories', JSON.stringify(customCategories));
    
    updateChart(chartData);
}

// Event menaruh transaksi baru
form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('item-name').value;
    const amount = document.getElementById('item-amount').value;
    const category = document.getElementById('item-category').value;
    const date = document.getElementById('item-date').value;

    if(name && amount && category && date) {
        transactions.push({ name, amount: parseFloat(amount), category, date });
        form.reset();
        document.getElementById('item-date').valueAsDate = new Date();
        updateUI();
    }
});

// Event menambah kategori baru (Custom Category)
addCategoryBtn.addEventListener('click', () => {
    const newCat = newCategoryInput.value.trim();
    if (newCat && !customCategories.includes(newCat)) {
        customCategories.push(newCat);
        newCategoryInput.value = '';
        renderCategories();
        updateUI();
    }
});

// Event ketika pilihan sorting diubah
sortOptions.addEventListener('change', updateUI);

function deleteItem(index) {
    transactions.splice(index, 1);
    updateUI();
}

function updateChart(dataValues) {
    const ctx = document.getElementById('expense-chart').getContext('2d');
    if (expenseChart) { expenseChart.destroy(); }
    
    // Generate warna acak otomatis untuk kategori kustom baru
    const colors = Object.keys(dataValues).map((_, i) => {
        const baseColors = ['#ff6384', '#36a2eb', '#ffce56', '#4bc0c0', '#9966ff'];
        return baseColors[i % baseColors.length];
    });

    expenseChart = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: Object.keys(dataValues),
            datasets: [{
                data: Object.values(dataValues),
                backgroundColor: colors
            }]
        },
        options: { responsive: true }
    });
}

// Inisialisasi awal aplikasi
renderCategories();
updateUI();

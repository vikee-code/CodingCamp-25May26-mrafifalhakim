// Memuat data transaksi dan kategori dari Local Storage browser
let transactions = JSON.parse(localStorage.getItem('transactions')) || [];

// Validasi & pengaman data Local Storage untuk kategori kustom
let customCategories = JSON.parse(localStorage.getItem('customCategories'));
if (!customCategories || !Array.isArray(customCategories) || customCategories.length === 0) {
    customCategories = ['Food', 'Transport', 'Fun'];
}

// Menangkap seluruh elemen DOM UI yang dibutuhkan
const form = document.getElementById('expense-form');
const list = document.getElementById('transaction-list');
const balanceDisplay = document.getElementById('total-balance');
const monthlyDisplay = document.getElementById('monthly-total');
const categorySelect = document.getElementById('item-category');
const sortOptions = document.getElementById('sort-options');
const newCategoryInput = document.getElementById('new-category-name');
const addCategoryBtn = document.getElementById('add-category-btn');

let expenseChart;

// Mengatur tanggal otomatis form ke hari ini secara default
document.getElementById('item-date').valueAsDate = new Date();

// Fungsi merender list kategori pada komponen dropdown select HTML & list tab Edit
function renderCategories() {
    // Reset dropdown select di form transaksi
    categorySelect.innerHTML = '<option value="">Select Category</option>';
    
    // Tangkap elemen list di tab Edit HTML
    const editList = document.getElementById('manage-category-list');
    if (editList) editList.innerHTML = '';

    customCategories.forEach((cat, index) => {
        // Render ke Dropdown Select Form Transaksi
        const option = document.createElement('option');
        option.value = cat;
        option.innerText = cat;
        categorySelect.appendChild(option);

        // Render ke Tab Edit (List Deletion)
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

// Fungsi utama untuk kalkulasi data, penyaringan urutan, dan update UI teks
function updateUI() {
    list.innerHTML = '';
    let total = 0;
    let monthlyTotal = 0;
    
    // Siapkan wadah objek chart berdasarkan list kategori yang aktif saat ini
    let chartData = {};
    customCategories.forEach(cat => chartData[cat] = 0);

    // Ambil tahun-bulan saat ini untuk penyaringan Monthly Summary (Format: YYYY-MM)
    const currentMonthYear = new Date().toISOString().slice(0, 7);

    // Salin data transaksi untuk proses pengurutan (Sorting) tanpa merusak data asli
    let sortedTransactions = [...transactions];
    const sortBy = sortOptions.value;
    
    if (sortBy === 'amount-asc') {
        sortedTransactions.sort((a, b) => a.amount - b.amount);
    } else if (sortBy === 'amount-desc') {
        sortedTransactions.sort((a, b) => b.amount - a.amount);
    } else if (sortBy === 'category') {
        sortedTransactions.sort((a, b) => a.category.localeCompare(b.category));
    } else {
        // Default: Mengurutkan dari tanggal terbaru (date-desc)
        sortedTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));
    }

    // Iterasi data transaksi yang telah diurutkan untuk kalkulasi saldo & render HTML
    sortedTransactions.forEach((t) => {
        total += parseFloat(t.amount);
        
        // Cek filter bulan berjalan untuk Monthly Summary
        if (t.date && t.date.startsWith(currentMonthYear)) {
            monthlyTotal += parseFloat(t.amount);
        }

        // Akumulasikan total nominal pengeluaran ke kategori masing-masing untuk chart
        if (chartData[t.category] !== undefined) {
            chartData[t.category] += parseFloat(t.amount);
        }

        // Cari index referensi asli array global untuk penanganan fungsi deleteItem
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

    // Perbarui teks informasi saldo utama aplikasi
    balanceDisplay.innerText = `Rp ${total.toLocaleString()}`;
    monthlyDisplay.innerText = `Bulan Ini: Rp ${monthlyTotal.toLocaleString()}`;
    
    // Amankan perubahan data terkini ke Local Storage browser Anda
    localStorage.setItem('transactions', JSON.stringify(transactions));
    localStorage.setItem('customCategories', JSON.stringify(customCategories));
    
    // PANGGIL FUNGSI GRAFIK: Mengirimkan data akumulasi pengeluaran kategori ke Chart.js
    updateChart(chartData);
}

// Handler event submit form untuk menyimpan catatan transaksi baru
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

// Handler event tombol klik untuk mendaftarkan kategori kustom baru buatan user
addCategoryBtn.addEventListener('click', () => {
    const newCat = newCategoryInput.value.trim();
    if (newCat && !customCategories.includes(newCat)) {
        customCategories.push(newCat);
        newCategoryInput.value = '';
        renderCategories();
        updateUI();
    }
});

// Handler event perubahan filter dropdown sorting untuk mentrigger render ulang
sortOptions.addEventListener('change', updateUI);

// Fungsi aksi tombol hapus transaksi
function deleteItem(index) {
    transactions.splice(index, 1);
    updateUI();
}

// Fungsi visualisasi Chart.js independen
function updateChart(dataValues) {
    const ctx = document.getElementById('expense-chart').getContext('2d');
    if (expenseChart) { expenseChart.destroy(); }
    
    // Konfigurasi palet warna dinamis dari kombinasi diskusi warna kita
    const colors = Object.keys(dataValues).map((_, i) => {
        const baseColors = ['#693a7e', '#ff8200', '#00b4d8', '#ff6b6b', '#4bc0c0', '#9966ff'];
        return baseColors[i % baseColors.length];
    });

    expenseChart = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: Object.keys(dataValues),
            datasets: [{
                data: Object.values(dataValues),
                backgroundColor: colors,
                borderWidth: 1,
                borderColor: '#141416' // Sesuai dengan warna dasar kartu gelap Anda
            }]
        },
        options: { 
            responsive: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: '#ffffff' } // Mengubah label teks chart menjadi putih agar kontras
                }
            }
        }
    });
}

// =======================================================
// LOGIKA OPERASIONAL TAB & MANAJEMEN DELETION KATEGORI
// =======================================================

// 1. Fungsi Pengendali Perpindahan Tab Visual (FIXED)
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

// 2. Fungsi Aksi Menghapus Kategori Kustom (FIXED)
function deleteCategory(index) {
    const categoryName = customCategories[index];

    // Proteksi: Mencegah penghapusan jika kategori tersebut sedang dipakai oleh transaksi aktif
    const isCategoryUsed = transactions.some(t => t.category === categoryName);
    if (isCategoryUsed) {
        alert(`Kategori "${categoryName}" tidak bisa dihapus karena masih digunakan dalam riwayat transaksi Anda.`);
        return;
    }

    // Proteksi minimal sistem: Menyisakan minimal 1 kategori agar tidak crash
    if (customCategories.length <= 1) {
        alert("Aplikasi membutuhkan minimal 1 kategori aktif.");
        return;
    }

    customCategories.splice(index, 1);
    localStorage.setItem('customCategories', JSON.stringify(customCategories));
    renderCategories();
    updateUI();
}

// Inisialisasi pemuatan komponen pertama kali saat web dibuka
renderCategories();
updateUI();

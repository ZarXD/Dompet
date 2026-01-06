<script>
  import { onMount } from 'svelte';
  import { Chart, registerables } from 'chart.js';
  import { exportToPDF } from '../utils/pdfExport';
  
  // Component imports
  import Header from './Header.svelte';
  import BalanceCard from './BalanceCard.svelte';
  import BudgetTracker from './BudgetTracker.svelte';
  import SmartInsights from './SmartInsights.svelte';
  import AIPrediction from './AIPrediction.svelte';
  import BillReminders from './BillReminders.svelte';
  import SavingsGoals from './SavingsGoals.svelte';
  import ReceiptScanner from './ReceiptScanner.svelte';
  
  // Utility imports
  import { formatIDR, getFrequencyLabel, formatDateShort } from '../utils/formatters.js';
  import { generateInsights, getDaysUntilDeadline } from '../utils/calculations.js';
  import { showSuccess, showError, showConfirm, toastSuccess, toastError } from '../utils/swal.js';
  import 'sweetalert2/dist/sweetalert2.min.css';
  import '../styles/swal-custom.css';
  
  Chart.register(...registerables);

  // Core state
  let transactions = [];
  let desc = '';
  let amount = '';
  let type = 'expense';
  let category = 'Lainnya';
  let notes = '';
  let loading = false;
  let monthlyBudget = 0;
  let recurringTransactions = [];
  let savingsGoals = [];
  let upcomingBills = [];
  let spendingPrediction = null;
  
  // Filter states
  let searchQuery = '';
  let typeFilter = 'all';
  let categoryFilter = 'all';
  
  // Modal states
  let editingTransaction = null;
  let showEditModal = false;
  let showInsightsModal = false;
  let showRecurringModal = false;
  let editingRecurring = null;
  let showGoalsModal = false;
  let editingGoal = null;
  let showReceiptScanner = false;
  
  // New goal
  let newGoal = {
    name: '',
    target: '',
    current: 0,
    deadline: ''
  };
  
  // New recurring transaction
  let newRecurring = {
    desc: '',
    amount: '',
    type: 'expense',
    category: 'Lainnya',
    frequency: 'monthly',
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
    lastGenerated: ''
  };
  
  const categories = ['Makanan', 'Transport', 'Belanja', 'Hiburan', 'Tagihan', 'Kesehatan', 'Pendidikan', 'Lainnya'];
  
  let categoryChartCanvas;
  let trendChartCanvas;
  let categoryChart;
  let trendChart;
  
  let insights = [];
  
  // Reactive calculations
  $: totalIncome = transactions.filter(t => t.type === 'income').reduce((acc, t) => acc + Number(t.amount), 0);
  $: totalExpense = transactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + Number(t.amount), 0);
  $: balance = totalIncome - totalExpense;
  
  $: thisMonth = new Date().getMonth() + 1;
  $: thisYear = new Date().getFullYear();
  $: budgetUsed = transactions
    .filter(t => {
      const tDate = new Date(t.date);
      return t.type === 'expense' && tDate.getMonth() + 1 === thisMonth && tDate.getFullYear() === thisYear;
    })
    .reduce((acc, t) => acc + Number(t.amount), 0);
  
  $: filteredTransactions = transactions.filter(t => {
    const matchesSearch = t.desc.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = typeFilter === 'all' || t.type === typeFilter;
    const matchesCategory = categoryFilter === 'all' || t.category === categoryFilter;
    return matchesSearch && matchesType && matchesCategory;
  });
  
  $: budgetPercentage = monthlyBudget > 0 ? (budgetUsed / monthlyBudget) * 100 : 0;
  
  // Update upcoming bills when recurring changes
  $: if (recurringTransactions.length > 0) {
    upcomingBills = calculateUpcomingBills();
  }
  
  // Update prediction when transactions change

  
  // Financial Insights
  $: insights = generateInsights(transactions, monthlyBudget, budgetUsed, totalIncome, totalExpense);
  
  onMount(async () => {
    if (typeof window !== 'undefined' && localStorage) {
      monthlyBudget = parseInt(localStorage.getItem('monthlyBudget') || '0');
      recurringTransactions = JSON.parse(localStorage.getItem('recurringTransactions') || '[]');
      savingsGoals = JSON.parse(localStorage.getItem('savingsGoals') || '[]');
    }
    await fetchTransactions();
    await checkRecurringTransactions();
    
    // Request notification permission
    requestNotificationPermission();
    
    // Check for bills due tomorrow and send notification
    if (upcomingBills.length > 0) {
      upcomingBills.filter(b => b.daysUntil <= 1).forEach(sendBillNotification);
    }
  });

  async function fetchTransactions() {
    loading = true;
    const res = await fetch('/api/transaksi');
    if (res.ok) {
      const data = await res.json();
      transactions = Array.isArray(data) ? data : [];
    }
    loading = false;
  }

  async function addTransaction() {
    if (!desc || !amount) {
      showError('Mohon isi keterangan dan jumlah', 'Data Tidak Lengkap');
      return;
    }
    loading = true;
    const res = await fetch('/api/transaksi', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ desc, amount, type, category, notes })
    });
    if (res.ok) {
      await fetchTransactions();
      toastSuccess(`Transaksi berhasil ditambahkan!`);
      desc = '';
      amount = '';
      notes = '';
    } else {
      toastError('Gagal menambahkan transaksi');
    }
    loading = false;
  }

  function editTransaction(transaction) {
    editingTransaction = { ...transaction };
    showEditModal = true;
  }

  async function saveEdit() {
    if (!editingTransaction) return;
    const res = await fetch('/api/transaksi', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editingTransaction)
    });
    if (res.ok) {
      await fetchTransactions();
      showEditModal = false;
      toastSuccess('Transaksi berhasil diperbarui!');
    } else {
      toastError('Gagal memperbarui transaksi');
    }
  }

  async function deleteTransaction(id) {
    const result = await showConfirm('Yakin ingin menghapus transaksi ini?', 'Konfirmasi Hapus');
    if (!result.isConfirmed) return;
    
    const res = await fetch('/api/transaksi', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id })
    });
    if (res.ok) {
      await fetchTransactions();
      toastSuccess('Transaksi berhasil dihapus!');
    } else {
      toastError('Gagal menghapus transaksi');
    }
  }

  function saveBudget(budget) {
    monthlyBudget = budget;
    if (typeof window !== 'undefined' && localStorage) {
      localStorage.setItem('monthlyBudget', monthlyBudget.toString());
    }
    toastSuccess('Budget bulanan berhasil diatur!');
  }

  // Recurring Transactions Management
  function openRecurringModal() {
    editingRecurring = null;
    newRecurring = {
      desc: '',
      amount: '',
      type: 'expense',
      category: 'Lainnya',
      frequency: 'monthly',
      startDate: new Date().toISOString().split('T')[0],
      endDate: '',
      lastGenerated: ''
    };
    showRecurringModal = true;
  }

  function openEditRecurring(recurring) {
    editingRecurring = recurring;
    newRecurring = { ...recurring };
    showRecurringModal = true;
  }

  function saveRecurring() {
    if (!newRecurring.desc || !newRecurring.amount) return;
    if (editingRecurring) {
      recurringTransactions = recurringTransactions.map(r => 
        r.id === editingRecurring.id ? { ...newRecurring, id: r.id, lastGenerated: r.lastGenerated } : r
      );
    } else {
      recurringTransactions = [...recurringTransactions, { ...newRecurring, id: Date.now(), lastGenerated: '' }];
    }
    if (typeof window !== 'undefined' && localStorage) {
      localStorage.setItem('recurringTransactions', JSON.stringify(recurringTransactions));
    }
    showRecurringModal = false;
  }

  function deleteRecurring(id) {
    if (!confirm('Hapus recurring ini?')) return;
    recurringTransactions = recurringTransactions.filter(r => r.id !== id);
    if (typeof window !== 'undefined' && localStorage) {
      localStorage.setItem('recurringTransactions', JSON.stringify(recurringTransactions));
    }
  }

  async function checkRecurringTransactions() {
    const today = new Date().toISOString().split('T')[0];
    for (const recurring of recurringTransactions) {
      if (shouldGenerateTransaction(recurring, today)) {
        await generateRecurringTransaction(recurring);
      }
    }
  }

  function shouldGenerateTransaction(recurring, today) {
    if (recurring.endDate && today > recurring.endDate) return false;
    if (!recurring.lastGenerated) return new Date(today) >= new Date(recurring.startDate);
    
    const daysSince = daysDiff(recurring.lastGenerated, today);
    if (recurring.frequency === 'daily') return daysSince >= 1;
    if (recurring.frequency === 'weekly') return daysSince >= 7;
    if (recurring.frequency === 'monthly') return new Date(today).getMonth() !== new Date(recurring.lastGenerated).getMonth();
    
    return false;
  }

  async function generateRecurringTransaction(recurring) {
    const res = await fetch('/api/transaksi', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        desc: `${recurring.desc} (Otomatis)`,
        amount: recurring.amount,
        type: recurring.type,
        category: recurring.category,
        notes: 'Generated from recurring transaction'
      })
    });
    
    if (res.ok) {
      recurring.lastGenerated = new Date().toISOString().split('T')[0];
      if (typeof window !== 'undefined' && localStorage) {
        localStorage.setItem('recurringTransactions', JSON.stringify(recurringTransactions));
      }
      await fetchTransactions();
    }
  }

  function daysDiff(date1, date2) {
    const d1 = new Date(date1);
    const d2 = new Date(date2);
    return Math.floor((d2 - d1) / (1000 * 60 * 60 * 24));
  }

  // Savings Goals Management
  function openGoalsModal() {
    editingGoal = null;
    newGoal = { name: '', target: '', current: 0, deadline: '' };
    showGoalsModal = true;
  }

  function openEditGoal(goal) {
    editingGoal = goal;
    newGoal = { ...goal };
    showGoalsModal = true;
  }

  function saveGoal() {
    if (!newGoal.name || !newGoal.target) return;
    
    if (editingGoal) {
      savingsGoals = savingsGoals.map(g => 
        g.id === editingGoal.id ? { ...newGoal, id: g.id } : g
      );
    } else {
      savingsGoals = [...savingsGoals, { ...newGoal, id: Date.now(), current: 0 }];
    }
    
    if (typeof window !== 'undefined' && localStorage) {
      localStorage.setItem('savingsGoals', JSON.stringify(savingsGoals));
    }
    showGoalsModal = false;
  }

  function deleteGoal(id) {
    if (!confirm('Hapus goal ini?')) return;
    savingsGoals = savingsGoals.filter(g => g.id !== id);
    if (typeof window !== 'undefined' && localStorage) {
      localStorage.setItem('savingsGoals', JSON.stringify(savingsGoals));
    }
  }

  // Receipt Scanner
  function openReceiptScanner() {
    showReceiptScanner = true;
  }

  async function handleExtractedData({ detail }) {
    // Auto-fill form with extracted data
    if (detail.amount) amount = detail.amount;
    if (detail.desc) desc = detail.desc;
    if (detail.category) category = detail.category;
    type = 'expense'; // Receipts are usually expenses
    showReceiptScanner = false;
    
    // Auto-submit if flag is set
    if (detail.autoSubmit) {
      await addTransaction(new Event('submit'));
    }
  }

  function addToGoal({ detail }) {
    const { id, amount: addAmount } = detail;
    savingsGoals = savingsGoals.map(g => {
      if (g.id === id) {
        const newCurrent = Math.min(Number(g.current) + Number(addAmount), Number(g.target));
        if (newCurrent >= Number(g.target) && Number(g.current) < Number(g.target)) {
          setTimeout(() => showSuccess(`Goal "${g.name}" sudah tercapai! 🎉`, 'Selamat!'), 100);
        }
        return { ...g, current: newCurrent };
      }
      return g;
    });
    if (typeof window !== 'undefined' && localStorage) {
      localStorage.setItem('savingsGoals', JSON.stringify(savingsGoals));
    }
  }

  // PDF Export
  async function handlePDFExport() {
    await exportToPDF({
      transactions: filteredTransactions,
      balance,
      totalIncome,
      totalExpense,
      includeCharts: true
    });
  }

  // Bill Reminders
  function calculateUpcomingBills() {
    const today = new Date();
    const next7Days = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
    
    const upcoming = recurringTransactions
      .filter(r => r.type === 'expense')
      .map(r => {
        const nextDue = calculateNextDueDate(r);
        if (!nextDue) return null;
        const dueDate = new Date(nextDue);
        if (dueDate >= today && dueDate <= next7Days) {
          const daysUntil = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));
          return { ...r, nextDue, daysUntil };
        }
        return null;
      })
      .filter(b => b !== null);
    
    return upcoming;
  }

  function calculateNextDueDate(recurring) {
    if (!recurring.startDate) return null;
    const today = new Date();
    const start = new Date(recurring.startDate);
    
    if (recurring.lastGenerated) {
      const last = new Date(recurring.lastGenerated);
      if (recurring.frequency === 'daily') {
        return new Date(last.getTime() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      } else if (recurring.frequency === 'weekly') {
        return new Date(last.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      } else if (recurring.frequency === 'monthly') {
        const next = new Date(last);
        next.setMonth(next.getMonth() + 1);
        return next.toISOString().split('T')[0];
      }
    }
    return start > today ? recurring.startDate : today.toISOString().split('T')[0];
  }

  function requestNotificationPermission() {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        Notification.requestPermission();
      }
    }
  }

  function sendBillNotification(bill) {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      new Notification('🔔 Tagihan Akan Jatuh Tempo', {
        body: `${bill.desc} - ${formatIDR(bill.amount)} (${bill.daysUntil} hari lagi)`,
        icon: '/favicon.svg'
      });
    }
  }

  function downloadCSV() {
    if (transactions.length === 0) {
      showError('Belum ada data untuk diexport!', 'Tidak Ada Data');
      return;
    }

    const csvContent = [
      ['Tanggal', 'Keterangan', 'Kategori', 'Tipe', 'Jumlah', 'Catatan'].join(','),
      ...transactions.map(t => [
        t.date,
        `"${t.desc}"`,
        t.category || '',
        t.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
        t.amount,
        `"${t.notes || ''}"`
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `MyDompet_${new Date().toISOString().slice(0,10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  // Charts (simplified - keeping as is for now)
  function updateCharts() {
    // Add canvas ready check
    if (!categoryChartCanvas || !trendChartCanvas) {
      console.log('⏳ Canvas not ready yet');
      return;
    }
    if (transactions.length === 0) {
      console.log('⏳ No transactions yet');
      return;
    }
    updateCategoryChart();
    updateTrendChart();
  }

  function updateCategoryChart() {
    if (!categoryChartCanvas) return;
    
    const expenseByCategory = {};
    transactions.filter(t => t.type === 'expense').forEach(t => {
      const cat = t.category || 'Lainnya';
      expenseByCategory[cat] = (expenseByCategory[cat] || 0) + Number(t.amount);
    });

    const labels = Object.keys(expenseByCategory);
    const data = Object.values(expenseByCategory);

    if (categoryChart) categoryChart.destroy();

    categoryChart = new Chart(categoryChartCanvas, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [{
          data,
          backgroundColor: [
            '#ef4444', '#f59e0b', '#10b981', '#3b82f6',
            '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'
          ]
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: '#fff' } }
        }
      }
    });
  }

  function updateTrendChart() {
    if (!trendChartCanvas) return;
    
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return d.toISOString().split('T')[0];
    });

    const incomeByDate = {};
    const expenseByDate = {};

    last7Days.forEach(date => {
      incomeByDate[date] = 0;
      expenseByDate[date] = 0;
    });

    transactions.forEach(t => {
      if (last7Days.includes(t.date)) {
        if (t.type === 'income') {
          incomeByDate[t.date] += Number(t.amount);
        } else {
          expenseByDate[t.date] += Number(t.amount);
        }
      }
    });

    if (trendChart) trendChart.destroy();

    trendChart = new Chart(trendChartCanvas, {
      type: 'line',
      data: {
        labels: last7Days,
        datasets: [
          {
            label: 'Pemasukan',
            data: last7Days.map(d => incomeByDate[d]),
            borderColor: '#10b981',
            backgroundColor: 'rgba(16, 185, 129, 0.1)',
            tension: 0.4
          },
          {
            label: 'Pengeluaran',
            data: last7Days.map(d => expenseByDate[d]),
            borderColor: '#ef4444',
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            tension: 0.4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: '#fff' } }
        },
        scales: {
          y: {
            ticks: { color: '#9ca3af' },
            grid: { color: 'rgba(255, 255, 255, 0.1)' }
          },
          x: {
            ticks: { color: '#9ca3af' },
            grid: { color: 'rgba(255, 255, 255, 0.1)' }
          }
        }
      }
    });
  }

  // Update charts when transactions change, but only after canvas is ready
  $: if (transactions.length > 0 && categoryChartCanvas && trendChartCanvas) {
    // Small delay to ensure canvas is mounted
    setTimeout(() => updateCharts(), 100);
  }
</script>

<div class="max-w-7xl mx-auto space-y-6">
  
  <!-- Header -->
  <Header 
    upcomingBillsCount={upcomingBills.length}
    on:openGoals={openGoalsModal}
    on:openRecurring={openRecurringModal}
    on:exportPDF={handlePDFExport}
    on:exportCSV={downloadCSV}
  />

  <!-- Balance Card -->
  <BalanceCard {balance} {totalIncome} {totalExpense} />

  <!-- Budget Tracker -->
  <BudgetTracker 
    {monthlyBudget} 
    {budgetUsed}
    on:saveBudget={(e) => saveBudget(e.detail)}
  />

  <!-- Financial Insights -->
  <SmartInsights {insights} />

  <!-- Savings Goals -->
  <SavingsGoals 
    goals={savingsGoals}
    on:openModal={openGoalsModal}
    on:edit={(e) => openEditGoal(e.detail)}
    on:delete={(e) => deleteGoal(e.detail)}
    on:addToGoal={addToGoal}
  />

  <!-- AI Spending Prediction -->
  <AIPrediction prediction={spendingPrediction} />

  <!-- Bill Reminders -->
  <BillReminders {upcomingBills} />

  <!-- Add Transaction Form -->
  <div class="bg-white/10 backdrop-blur-2xl p-6 rounded-3xl shadow-2xl border border-white/20">
    <h3 class="text-lg font-bold text-white mb-4">Tambah Transaksi</h3>
    
    <form on:submit|preventDefault={addTransaction} class="space-y-3">
      <select bind:value={type} class="w-full p-3 border border-white/10 rounded-xl bg-white/5 text-white focus:ring-2 focus:ring-purple-500 focus:outline-none">
        <option value="expense">Pengeluaran</option>
        <option value="income">Pemasukan</option>
      </select>
      
      <select bind:value={category} class="w-full p-3 border border-white/10 rounded-xl bg-white/5 text-white focus:ring-2 focus:ring-purple-500 focus:outline-none">
        {#each categories as cat}
          <option value={cat}>{cat}</option>
        {/each}
      </select>
      
      <input bind:value={amount} type="number" placeholder="Nominal" required class="w-full p-3 border border-white/10 rounded-xl bg-white/5 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:outline-none" />
      <input bind:value={desc} type="text" placeholder="Keterangan" required class="w-full p-3 border border-white/10 rounded-xl bg-white/5 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:outline-none" />
      <input bind:value={notes} type="text" placeholder="Catatan (opsional)" class="w-full p-3 border border-white/10 rounded-xl bg-white/5 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:outline-none" />
      
      <!-- Receipt Scanner Button -->
      <button 
        type="button"
        on:click={openReceiptScanner}
        class="w-full px-6 py-3 bg-gradient-to-r from-orange-600 to-pink-600 hover:from-orange-500 hover:to-pink-500 text-white rounded-xl font-bold transition flex items-center justify-center gap-2"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
          <path fill-rule="evenodd" d="M4 5a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-1.586a1 1 0 01-.707-.293l-1.121-1.121A2 2 0 0011.172 3H8.828a2 2 0 00-1.414.586L6.293 4.707A1 1 0 015.586 5H4zm6 9a3 3 0 100-6 3 3 0 000 6z" clip-rule="evenodd" />
        </svg>
        🤖 AI Scan Receipt (Gemini)
      </button>
      
      <button type="submit" disabled={loading} class="w-full px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 disabled:opacity-50 text-white rounded-xl font-bold transition">
        {loading ? 'Loading...' : 'Tambah Transaksi'}
      </button>
    </form>
  </div>

  <!-- Visual Statistics -->
  <div class="bg-white/10 backdrop-blur-2xl p-4 md:p-6 rounded-3xl shadow-2xl border border-white/20">
    <h3 class="text-base md:text-lg font-bold text-white mb-4">Visual Statistics</h3>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
      <div>
        <h4 class="text-xs md:text-sm font-medium text-gray-300 mb-2">Spending by Category</h4>
        <div class="h-48 md:h-64">
          <canvas bind:this={categoryChartCanvas}></canvas>
        </div>
      </div>
      <div>
        <h4 class="text-xs md:text-sm font-medium text-gray-300 mb-2">Income vs Expense Trend (7 Days)</h4>
        <div class="h-48 md:h-64">
          <canvas bind:this={trendChartCanvas}></canvas>
        </div>
      </div>
    </div>
  </div>

  <!-- Transaction List -->
  <div class="bg-white/10 backdrop-blur-2xl p-6 rounded-3xl shadow-2xl border border-white/20">
    <h3 class="text-lg font-bold text-white mb-4">Riwayat Transaksi</h3>
    
    <!-- Filters -->
    <div class="grid md:grid-cols-3 gap-3 mb-4">
      <input 
        bind:value={searchQuery}
        type="text"
        placeholder="Cari transaksi..."
        class="p-3 border border-white/10 rounded-xl bg-white/5 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:outline-none"
      />
      <select bind:value={typeFilter} class="p-3 border border-white/10 rounded-xl bg-white/5 text-white focus:ring-2 focus:ring-purple-500 focus:outline-none">
        <option value="all">Semua Tipe</option>
        <option value="income">Pemasukan</option>
        <option value="expense">Pengeluaran</option>
      </select>
      <select bind:value={categoryFilter} class="p-3 border border-white/10 rounded-xl bg-white/5 text-white focus:ring-2 focus:ring-purple-500 focus:outline-none">
        <option value="all">Semua Kategori</option>
        {#each categories as cat}
          <option value={cat}>{cat}</option>
        {/each}
      </select>
    </div>

    <!-- Transaction table -->
    <div class="overflow-x-auto">
      <table class="w-full">
        <thead>
          <tr class="border-b border-white/10">
            <th class="text-left py-3 px-2 text-xs text-gray-400 font-medium">Tanggal</th>
            <th class="text-left py-3 px-2 text-xs text-gray-400 font-medium">Keterangan</th>
            <th class="text-left py-3 px-2 text-xs text-gray-400 font-medium">Kategori</th>
            <th class="text-right py-3 px-2 text-xs text-gray-400 font-medium">Jumlah</th>
            <th class="text-right py-3 px-2 text-xs text-gray-400 font-medium">Aksi</th>
          </tr>
        </thead>
        <tbody>
          {#each filteredTransactions as transaction}
            <tr class="border-b border-white/5 hover:bg-white/5 transition">
              <td class="py-3 px-2 text-sm text-gray-300">{formatDateShort(transaction.date)}</td>
              <td class="py-3 px-2">
                <div class="text-sm text-white font-medium">{transaction.desc}</div>
                {#if transaction.notes}
                  <div class="text-xs text-gray-400">{transaction.notes}</div>
                {/if}
              </td>
              <td class="py-3 px-2 text-sm text-gray-300">{transaction.category || '-'}</td>
              <td class="py-3 px-2 text-right">
                <span class="text-sm font-bold {transaction.type === 'income' ? 'text-green-400' : 'text-red-400'}">
                  {transaction.type === 'income' ? '+' : '-'}{formatIDR(transaction.amount)}
                </span>
              </td>
              <td class="py-3 px-2 text-right space-x-2">
                <button on:click={() => editTransaction(transaction)} class="text-cyan-400 hover:text-cyan-300 text-sm">Edit</button>
                <button on:click={() => deleteTransaction(transaction.id)} class="text-red-400 hover:text-red-300 text-sm">Hapus</button>
              </td>
            </tr>
          {:else}
            <tr>
              <td colspan="5" class="py-8 text-center text-gray-400">Tidak ada transaksi</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </div>

</div>

<!-- Edit Transaction Modal -->
{#if showEditModal && editingTransaction}
  <div class="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" on:click={(e) => e.target === e.currentTarget && (showEditModal = false)} on:keydown={(e) => e.key === 'Escape' && (showEditModal = false)} role="dialog" aria-modal="true" tabindex="-1">
    <div class="bg-[#1e293b] border border-white/20 rounded-2xl p-6 max-w-md w-full" role="document">
      <h3 class="text-xl font-bold text-white mb-4">Edit Transaksi</h3>
      
      <div class="space-y-3">
        <select bind:value={editingTransaction.type} class="w-full p-3 border border-white/10 rounded-xl bg-white/5 text-white focus:ring-2 focus:ring-purple-500 focus:outline-none">
          <option value="expense">Pengeluaran</option>
          <option value="income">Pemasukan</option>
        </select>
        
        <select bind:value={editingTransaction.category} class="w-full p-3 border border-white/10 rounded-xl bg-white/5 text-white focus:ring-2 focus:ring-purple-500 focus:outline-none">
          {#each categories as cat}
            <option value={cat}>{cat}</option>
          {/each}
        </select>
        
        <input bind:value={editingTransaction.amount} type="number" placeholder="Nominal" class="w-full p-3 border border-white/10 rounded-xl bg-white/5 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:outline-none" />
        <input bind:value={editingTransaction.desc} type="text" placeholder="Keterangan" class="w-full p-3 border border-white/10 rounded-xl bg-white/5 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:outline-none" />
        <input bind:value={editingTransaction.notes} type="text" placeholder="Catatan" class="w-full p-3 border border-white/10 rounded-xl bg-white/5 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:outline-none" />
        <input bind:value={editingTransaction.date} type="date" class="w-full p-3 border border-white/10 rounded-xl bg-white/5 text-white focus:ring-2 focus:ring-purple-500 focus:outline-none" />
      </div>
      
      <div class="flex gap-3 mt-6">
        <button on:click={() => showEditModal = false} class="flex-1 px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl font-bold transition">
          Batal
        </button>
        <button on:click={saveEdit} class="flex-1 px-4 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white rounded-xl font-bold transition">
          Simpan
        </button>
      </div>
    </div>
  </div>
{/if}

<!-- Recurring Transactions Modal -->
{#if showRecurringModal}
  <div class="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" on:click={(e) => e.target === e.currentTarget && (showRecurringModal = false)} on:keydown={(e) => e.key === 'Escape' && (showRecurringModal = false)} role="dialog" aria-modal="true" tabindex="-1">
    <div class="bg-[#1e293b] border border-white/20 rounded-2xl p-6 max-w-md w-full" role="document">
      <h3 class="text-xl font-bold text-white mb-4">{editingRecurring ? 'Edit' : 'Tambah'} Transaksi Berulang</h3>
      
      <div class="space-y-3">
        <select bind:value={newRecurring.type} class="w-full p-3 border border-white/10 rounded-xl bg-white/5 text-white focus:ring-2 focus:ring-purple-500 focus:outline-none">
          <option value="expense">Pengeluaran</option>
          <option value="income">Pemasukan</option>
        </select>
        
        <select bind:value={newRecurring.category} class="w-full p-3 border border-white/10 rounded-xl bg-white/5 text-white focus:ring-2 focus:ring-purple-500 focus:outline-none">
          {#each categories as cat}
            <option value={cat}>{cat}</option>
          {/each}
        </select>
        
        <input bind:value={newRecurring.amount} type="number" placeholder="Nominal" class="w-full p-3 border border-white/10 rounded-xl bg-white/5 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:outline-none" />
        <input bind:value={newRecurring.desc} type="text" placeholder="Keterangan (contoh: Gaji Bulanan)" class="w-full p-3 border border-white/10 rounded-xl bg-white/5 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:outline-none" />
        
        <select bind:value={newRecurring.frequency} class="w-full p-3 border border-white/10 rounded-xl bg-white/5 text-white focus:ring-2 focus:ring-purple-500 focus:outline-none">
          <option value="daily">Harian</option>
          <option value="weekly">Mingguan</option>
          <option value="monthly">Bulanan</option>
        </select>
        
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label for="recurring-start-date" class="text-xs text-gray-400 mb-1 block">Mulai</label>
            <input id="recurring-start-date" bind:value={newRecurring.startDate} type="date" class="w-full p-3 border border-white/10 rounded-xl bg-white/5 text-white focus:ring-2 focus:ring-purple-500 focus:outline-none" />
          </div>
          <div>
            <label for="recurring-end-date" class="text-xs text-gray-400 mb-1 block">Berakhir (opsional)</label>
            <input id="recurring-end-date" bind:value={newRecurring.endDate} type="date" class="w-full p-3 border border-white/10 rounded-xl bg-white/5 text-white focus:ring-2 focus:ring-purple-500 focus:outline-none" />
          </div>
        </div>
      </div>
      
      <div class="flex gap-3 mt-6">
        <button on:click={() => showRecurringModal = false} class="flex-1 px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl font-bold transition">
          Batal
        </button>
        <button on:click={saveRecurring} class="flex-1 px-4 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white rounded-xl font-bold transition">
          {editingRecurring ? 'Update' : 'Simpan'}
        </button>
      </div>
      
      {#if recurringTransactions.length > 0 && !editingRecurring}
        <div class="mt-6 pt-6 border-t border-white/10">
          <h4 class="text-sm font-bold text-white mb-3">Transaksi Berulang Aktif ({recurringTransactions.length})</h4>
          <div class="space-y-2 max-h-60 overflow-y-auto">
            {#each recurringTransactions as recurring}
              <div class="p-3 bg-white/5 rounded-xl border border-white/10 hover:bg-white/10 transition">
                <div class="flex justify-between items-start gap-2">
                  <div class="flex-1 min-w-0">
                    <p class="text-sm font-bold text-white truncate">{recurring.desc}</p>
                    <p class="text-xs text-gray-400">
                      {getFrequencyLabel(recurring.frequency)} • {formatIDR(recurring.amount)}
                      {#if recurring.lastGenerated}
                        <span class="text-green-400">• Terakhir: {formatDateShort(recurring.lastGenerated)}</span>
                      {/if}
                    </p>
                  </div>
                  <div class="flex gap-1">
                    <button on:click={() => openEditRecurring(recurring)} class="p-1.5 hover:bg-white/10 rounded-lg transition text-cyan-400" aria-label="Edit recurring transaction">
                      <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                      </svg>
                    </button>
                    <button on:click={() => deleteRecurring(recurring.id)} class="p-1.5 hover:bg-white/10 rounded-lg transition text-red-400" aria-label="Delete recurring transaction">
                      <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                        <path fill-rule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clip-rule="evenodd" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            {/each}
          </div>
        </div>
      {/if}
    </div>
  </div>
{/if}

<!-- Savings Goals Modal -->
{#if showGoalsModal}
  <div class="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" on:click={(e) => e.target === e.currentTarget && (showGoalsModal = false)} on:keydown={(e) => e.key === 'Escape' && (showGoalsModal = false)} role="dialog" aria-modal="true" tabindex="-1">
    <div class="bg-[#1e293b] border border-white/20 rounded-2xl p-6 max-w-md w-full" role="document">
      <h3 class="text-xl font-bold text-white mb-4">{editingGoal ? 'Edit' : 'Tambah'} Savings Goal</h3>
      
      <div class="space-y-3">
        <input bind:value={newGoal.name} type="text" placeholder="Nama Goal (contoh: Liburan Bali)" class="w-full p-3 border border-white/10 rounded-xl bg-white/5 text-white placeholder-gray-400 focus:ring-2 focus:ring-green-500 focus:outline-none" />
        <input bind:value={newGoal.target} type="number" placeholder="Target Nominal" class="w-full p-3 border border-white/10 rounded-xl bg-white/5 text-white placeholder-gray-400 focus:ring-2 focus:ring-green-500 focus:outline-none" />
        
        {#if editingGoal}
          <input bind:value={newGoal.current} type="number" placeholder="Progress Saat Ini" class="w-full p-3 border border-white/10 rounded-xl bg-white/5 text-white placeholder-gray-400 focus:ring-2 focus:ring-green-500 focus:outline-none" />
        {/if}
        
        <div>
          <label for="goal-deadline" class="text-xs text-gray-400 mb-1 block">Deadline (opsional)</label>
          <input id="goal-deadline" bind:value={newGoal.deadline} type="date" class="w-full p-3 border border-white/10 rounded-xl bg-white/5 text-white focus:ring-2 focus:ring-green-500 focus:outline-none" />
        </div>
      </div>
      
      <div class="flex gap-3 mt-6">
        <button on:click={() => showGoalsModal = false} class="flex-1 px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl font-bold transition">
          Batal
        </button>
        <button on:click={saveGoal} class="flex-1 px-4 py-3 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white rounded-xl font-bold transition">
          {editingGoal ? 'Update' : 'Simpan'}
        </button>
      </div>
    </div>
  </div>
{/if}

<!-- Receipt Scanner Modal -->
{#if showReceiptScanner}
  <ReceiptScanner 
    onClose={() => showReceiptScanner = false}
    on:extracted={handleExtractedData}
  />
{/if}

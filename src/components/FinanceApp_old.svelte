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
  
  // Utility imports
  import { formatIDR, getFrequencyLabel } from '../utils/formatters.js';
  import { generateInsights, predictSpending } from '../utils/calculations.js';
  
  Chart.register(...registerables);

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
  let investments = [];
  let debts = [];
  
  // Filter states
  let searchQuery = '';
  let filterType = 'all';
  let filterCategory = 'all';
  let dateFilter = 'all'; // all, today, week, month
  
  // Modal states
  let editingTransaction = null;
  let showEditModal = false;
  let showInsightsModal = false;
  let showRecurringModal = false;
  let editingRecurring = null;
  let showGoalsModal = false;
  let editingGoal = null;
  let showInvestmentModal = false;
  let showDebtModal = false;
  let showReceiptModal = false;
  let currentReceipt = null;
  
  // New goal
  let newGoal = {
    name: '',
    target: '',
    current: 0,
    deadline: ''
  };
  
  // New investment
  let newInvestment = {
    ticker: '',
    name: '',
    quantity: '',
    buyPrice: '',
    buyDate: new Date().toISOString().split('T')[0]
  };
  
  // New debt
  let newDebt = {
    debtorName: '',
    amount: '',
    description: '',
    dueDate: '',
    isPaid: false
  };
  
  // New recurring transaction
  let newRecurring = {
    desc: '',
    amount: '',
    type: 'expense',
    category: 'Lainnya',
    frequency: 'monthly',
    startDate: new Date().toISOString().split('T')[0],
    endDate: ''
  };

  // Categories
  const categories = [
    'Makanan & Minuman',
    'Transportasi',
    'Belanja',
    'Hiburan',
    'Tagihan',
    'Kesehatan',
    'Pendidikan',
    'Lainnya'
  ];

  const categoryColors = {
    'Makanan & Minuman': 'bg-orange-500/20 text-orange-300 border-orange-500/30',
    'Transportasi': 'bg-blue-500/20 text-blue-300 border-blue-500/30',
    'Belanja': 'bg-purple-500/20 text-purple-300 border-purple-500/30',
    'Hiburan': 'bg-pink-500/20 text-pink-300 border-pink-500/30',
    'Tagihan': 'bg-red-500/20 text-red-300 border-red-500/30',
    'Kesehatan': 'bg-green-500/20 text-green-300 border-green-500/30',
    'Pendidikan': 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
    'Lainnya': 'bg-gray-500/20 text-gray-300 border-gray-500/30'
  };

  // Charts
  let categoryChartCanvas;
  let trendChartCanvas;
  let categoryChart;
  let trendChart;

  // Reactive calculations
  $: totalIncome = transactions.filter(t => t.type === 'income').reduce((acc, t) => acc + Number(t.amount), 0);
  $: totalExpense = transactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + Number(t.amount), 0);
  $: balance = totalIncome - totalExpense;
  
  $: filteredTransactions = transactions.filter(t => {
    const matchesSearch = t.desc.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = filterType === 'all' || t.type === filterType;
    const matchesCategory = filterCategory === 'all' || t.category === filterCategory;
    
    let matchesDate = true;
    if (dateFilter !== 'all') {
      const tDate = new Date(t.date);
      const today = new Date();
      
      if (dateFilter === 'today') {
        matchesDate = tDate.toDateString() === today.toDateString();
      } else if (dateFilter === 'week') {
        const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
        matchesDate = tDate >= weekAgo;
      } else if (dateFilter === 'month') {
        matchesDate = tDate.getMonth() === today.getMonth() && tDate.getFullYear() === today.getFullYear();
      }
    }
    
    return matchesSearch && matchesType && matchesCategory && matchesDate;
  });

  $: budgetUsed = dateFilter === 'month' 
    ? filteredTransactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + Number(t.amount), 0)
    : totalExpense;
  
  $: budgetPercentage = monthlyBudget > 0 ? (budgetUsed / monthlyBudget) * 100 : 0;

  // Update upcoming bills when recurring changes
  $: if (recurringTransactions.length > 0) {
    upcomingBills = calculateUpcomingBills();
  }

  // Update prediction when transactions change
  $: if (transactions.length > 0) {
    spendingPrediction = predictSpending();
  }

  // Financial Insights
  $: insights = generateInsights(transactions, monthlyBudget, budgetUsed, totalIncome, totalExpense);

  function generateInsights(trans, budget, used, income, expense) {
    const insightsList = [];
    
    // Budget Alert
    if (budget > 0 && used > budget) {
      insightsList.push({
        type: 'warning',
        icon: '⚠️',
        title: 'Budget Terlampaui',
        message: `Pengeluaran melampaui budget sebesar ${formatIDR(used - budget)} (${((used/budget - 1) * 100).toFixed(0)}%)`
      });
    } else if (budget > 0 && (used/budget) > 0.8 && (used/budget) <= 1) {
      insightsList.push({
        type: 'caution',
        icon: '📊',
        title: 'Mendekati Limit Budget',
        message: `Budget terpakai ${(used/budget * 100).toFixed(0)}%. Sisa ${formatIDR(budget - used)}`
      });
    }

    // Category Analysis
    const categorySpending = {};
    trans.filter(t => t.type === 'expense').forEach(t => {
      const cat = t.category || 'Lainnya';
      categorySpending[cat] = (categorySpending[cat] || 0) + Number(t.amount);
    });

    const sortedCategories = Object.entries(categorySpending).sort((a, b) => b[1] - a[1]);
    if (sortedCategories.length > 0) {
      const topCategory = sortedCategories[0];
      const percentage = expense > 0 ? (topCategory[1] / expense * 100).toFixed(0) : 0;
      insightsList.push({
        type: 'info',
        icon: '📈',
        title: 'Kategori Pengeluaran Terbesar',
        message: `${topCategory[0]}: ${formatIDR(topCategory[1])} (${percentage}% dari total pengeluaran)`
      });
    }

    // Unusual Spending Detection
    if (trans.length > 30) {
      const avgExpense = expense / trans.filter(t => t.type === 'expense').length;
      const highTransactions = trans.filter(t => t.type === 'expense' && Number(t.amount) > avgExpense * 3);
      if (highTransactions.length > 0) {
        insightsList.push({
          type: 'info',
          icon: '🔔',
          title: 'Transaksi Tidak Biasa',
          message: `Terdeteksi ${highTransactions.length} transaksi dengan nilai jauh di atas rata-rata`
        });
      }
    }

    // Savings Rate
    if (income > 0 && income > expense) {
      const savingsRate = ((income - expense) / income * 100).toFixed(0);
      if (savingsRate >= 20) {
        insightsList.push({
          type: 'success',
          icon: '💰',
          title: 'Mantap! Menabung Konsisten',
          message: `Anda menabung ${savingsRate}% dari pendapatan (${formatIDR(income - expense)})`
        });
      } else if (savingsRate > 0) {
        insightsList.push({
          type: 'tip',
          icon: '💡',
          title: 'Tips Menabung',
          message: `Saving rate: ${savingsRate}%. Coba targetkan minimal 20% untuk keuangan yang lebih sehat`
        });
      }
    } else if (income > 0 && expense >= income) {
      insightsList.push({
        type: 'warning',
        icon: '🎯',
        title: 'Pengeluaran Melebihi Pemasukan',
        message: `Kurangi pengeluaran atau tingkatkan pendapatan untuk mencapai keseimbangan finansial`
      });
    }

    // Monthly comparison (if we have data from previous month)
    const thisMonth = new Date().getMonth();
    const lastMonth = thisMonth === 0 ? 11 : thisMonth - 1;
    const thisMonthExpense = trans.filter(t => {
      const d = new Date(t.date);
      return t.type === 'expense' && d.getMonth() === thisMonth;
    }).reduce((acc, t) => acc + Number(t.amount), 0);
    const lastMonthExpense = trans.filter(t => {
      const d = new Date(t.date);
      return t.type === 'expense' && d.getMonth() === lastMonth;
    }).reduce((acc, t) => acc + Number(t.amount), 0);

    if (lastMonthExpense > 0) {
      const diff = thisMonthExpense - lastMonthExpense;
      const diffPercentage = (diff / lastMonthExpense * 100).toFixed(0);
      if (Math.abs(diff) > lastMonthExpense * 0.1) {
        insightsList.push({
          type: diff > 0 ? 'caution' : 'success',
          icon: diff > 0 ? '📉' : '📈',
          title: 'Perbandingan Bulan Lalu',
          message: `Pengeluaran bulan ini ${diff > 0 ? 'naik' : 'turun'} ${Math.abs(diffPercentage)}% (${formatIDR(Math.abs(diff))})`
        });
      }
    }

    return insightsList;
  }

  const formatIDR = (num) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num);

  onMount(async () => {
    // Initialize from localStorage
    if (typeof window !== 'undefined' && localStorage) {
      monthlyBudget = parseInt(localStorage.getItem('monthlyBudget') || '0');
      recurringTransactions = JSON.parse(localStorage.getItem('recurringTransactions') || '[]');
      savingsGoals = JSON.parse(localStorage.getItem('savingsGoals') || '[]');
      investments = JSON.parse(localStorage.getItem('investments') || '[]');
      debts = JSON.parse(localStorage.getItem('debts') || '[]');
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
    const res = await fetch('/api/transaksi');
    if (res.ok) {
      const data = await res.json();
      transactions = Array.isArray(data) ? data : [];
      updateCharts();
    } else {
      transactions = [];
    }
  }

  async function addTransaction() {
    if (!desc || !amount) return;
    loading = true;
    const res = await fetch('/api/transaksi', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ desc, amount, type, category, notes })
    });
    if (res.ok) {
      await fetchTransactions(); 
      desc = ''; amount = ''; notes = ''; category = 'Lainnya';
    }
    loading = false;
  }

  async function deleteTransaction(id) {
    if (!confirm('Hapus transaksi ini?')) return;
    
    const res = await fetch('/api/transaksi', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id })
    });
    
    if (res.ok) {
      await fetchTransactions();
    }
  }

  function openEditModal(transaction) {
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
      editingTransaction = null;
    }
  }

  function saveBudget() {
    if (typeof window !== 'undefined' && localStorage) {
      localStorage.setItem('monthlyBudget', monthlyBudget.toString());
    }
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
      endDate: ''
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
    if (!confirm('Hapus transaksi berulang ini?')) return;
    recurringTransactions = recurringTransactions.filter(r => r.id !== id);
    if (typeof window !== 'undefined' && localStorage) {
      localStorage.setItem('recurringTransactions', JSON.stringify(recurringTransactions));
    }
  }

  async function checkRecurringTransactions() {
    const today = new Date().toISOString().split('T')[0];
    let hasGenerated = false;
    
    for (const recurring of recurringTransactions) {
      if (!recurring.startDate || new Date(recurring.startDate) > new Date()) continue;
      if (recurring.endDate && new Date(recurring.endDate) < new Date()) continue;
      
      const shouldGenerate = !recurring.lastGenerated || 
        (recurring.frequency === 'daily' && recurring.lastGenerated !== today) ||
        (recurring.frequency === 'weekly' && daysDiff(recurring.lastGenerated, today) >= 7) ||
        (recurring.frequency === 'monthly' && (
          new Date(recurring.lastGenerated).getMonth() !== new Date().getMonth() ||
          new Date(recurring.lastGenerated).getFullYear() !== new Date().getFullYear()
        ));

      if (shouldGenerate) {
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
          recurring.lastGenerated = today;
          hasGenerated = true;
        }
      }
    }

    if (hasGenerated) {
      if (typeof window !== 'undefined' && localStorage) {
        localStorage.setItem('recurringTransactions', JSON.stringify(recurringTransactions));
      }
      await fetchTransactions();
    }
  }

  function daysDiff(date1, date2) {
    if (!date1 || !date2) return 999;
    const d1 = new Date(date1);
    const d2 = new Date(date2);
    return Math.floor((d2 - d1) / (1000 * 60 * 60 * 24));
  }

  function getFrequencyLabel(freq) {
    return freq === 'daily' ? 'Harian' : freq === 'weekly' ? 'Mingguan' : 'Bulanan';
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

  function addToGoal(goalId, amount) {
    savingsGoals = savingsGoals.map(g => {
      if (g.id === goalId) {
        const newCurrent = Math.min(Number(g.current) + Number(amount), Number(g.target));
        if (newCurrent >= Number(g.target) && Number(g.current) < Number(g.target)) {
          setTimeout(() => alert(`🎉 Selamat! Goal "${g.name}" tercapai!`), 100);
        }
        return { ...g, current: newCurrent };
      }
      return g;
    });
    if (typeof window !== 'undefined' && localStorage) {
      localStorage.setItem('savingsGoals', JSON.stringify(savingsGoals));
    }
  }

  function getDaysUntilDeadline(deadline) {
    if (!deadline) return null;
    const today = new Date();
    const target = new Date(deadline);
    const diff = Math.ceil((target - today) / (1000 * 60 * 60 * 24));
    return diff;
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

  // AI Spending Predictor
  function predictSpending() {
    // Get monthly spending for last 6 months
    const monthlyData = [];
    const today = new Date();
    
    for (let i = 5; i >= 0; i--) {
      const month = new Date(today);
      month.setMonth(month.getMonth() - i);
      const monthStr = month.getMonth() + 1;
      const yearStr = month.getFullYear();
      
      const spending = transactions
        .filter(t => {
          const tDate = new Date(t.date);
          return t.type === 'expense' && 
                 tDate.getMonth() + 1 === monthStr && 
                 tDate.getFullYear() === yearStr;
        })
        .reduce((acc, t) => acc + Number(t.amount), 0);
      
      monthlyData.push({ month: i, spending });
    }

    if (monthlyData.length < 3) return null;

    // Linear regression
    const n = monthlyData.length;
    const sumX = monthlyData.reduce((acc, d) => acc + d.month, 0);
    const sumY = monthlyData.reduce((acc, d) => acc + d.spending, 0);
    const sumXY = monthlyData.reduce((acc, d) => acc + d.month * d.spending, 0);
    const sumX2 = monthlyData.reduce((acc, d) => acc + d.month * d.month, 0);

    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;

    // Predict next month (month 6)
    const prediction = slope * 6 + intercept;

    // Calculate confidence (based on variance)
    const avgSpending = sumY / n;
    const variance = monthlyData.reduce((acc, d) => acc + Math.pow(d.spending - avgSpending, 2), 0) / n;
    const stdDev = Math.sqrt(variance);
    const confidence = stdDev < avgSpending * 0.2 ? 'high' : stdDev < avgSpending * 0.4 ? 'medium' : 'low';

    // Trend
    const trend = slope > avgSpending * 0.05 ? 'increasing' : slope < -avgSpending * 0.05 ? 'decreasing' : 'stable';

    return {
      amount: Math.max(0, prediction),
      confidence,
      trend,
      historicalAvg: avgSpending
    };
  }

  // Investment Management
  function openInvestmentModal() {
    newInvestment = { ticker: '', name: '', quantity: '', buyPrice: '', buyDate: new Date().toISOString().split('T')[0] };
    showInvestmentModal = true;
  }

  function saveInvestment() {
    if (!newInvestment.ticker || !newInvestment.quantity || !newInvestment.buyPrice) return;
    
    investments = [...investments, { ...newInvestment, id: Date.now(), currentPrice: newInvestment.buyPrice }];
    
    if (typeof window !== 'undefined' && localStorage) {
      localStorage.setItem('investments', JSON.stringify(investments));
    }
    showInvestmentModal = false;
  }

  function deleteInvestment(id) {
    if (!confirm('Hapus investment ini?')) return;
    investments = investments.filter(i => i.id !== id);
    if (typeof window !== 'undefined' && localStorage) {
      localStorage.setItem('investments', JSON.stringify(investments));
    }
  }

  // Debt Management
  function openDebtModal() {
    newDebt = { debtorName: '', amount: '', description: '', dueDate: '', isPaid: false };
    showDebtModal = true;
  }

  function saveDebt() {
    if (!newDebt.debtorName || !newDebt.amount) return;
    
    debts = [...debts, { ...newDebt, id: Date.now(), createdDate: new Date().toISOString().split('T')[0] }];
    
    if (typeof window !== 'undefined' && localStorage) {
      localStorage.setItem('debts', JSON.stringify(debts));
    }
    showDebtModal = false;
  }

  function toggleDebtPaid(id) {
    debts = debts.map(d => d.id === id ? { ...d, isPaid: !d.isPaid } : d);
    if (typeof window !== 'undefined' && localStorage) {
      localStorage.setItem('debts', JSON.stringify(debts));
    }
  }

  function deleteDebt(id) {
    if (!confirm('Hapus debt ini?')) return;
    debts = debts.filter(d => d.id !== id);
    if (typeof window !== 'undefined' && localStorage) {
      localStorage.setItem('debts', JSON.stringify(debts));
    }
  }

  // Receipt Management
  function handleReceiptUpload(event, transactionId) {
    const file = event.target.files[0];
    if (!file) return;
    
    // Limit to 500KB
    if (file.size > 500000) {
      alert('File terlalu besar! Max 500KB');
      return;
    }
    
    const reader = new FileReader();
    reader.onload = (e) => {
      transactions = transactions.map(t => 
        t.id === transactionId ? { ...t, receipt: e.target.result } : t
      );
      // Would need to update via API in real implementation
    };
    reader.readAsDataURL(file);
  }

  function viewReceipt(receipt) {
    currentReceipt = receipt;
    showReceiptModal = true;
  }

  function deleteReceipt(transactionId) {
    if (!confirm('Hapus receipt?')) return;
    transactions = transactions.map(t => 
      t.id === transactionId ? { ...t, receipt: undefined } : t
    );
  }

  function downloadCSV() {
    if (transactions.length === 0) return alert("Belum ada data untuk diexport!");

    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Tanggal,Keterangan,Tipe,Kategori,Nominal (IDR),Catatan\n";

    transactions.forEach(t => {
      let safeDesc = (t.desc || '').replace(/,/g, " ");
      let safeNotes = (t.notes || '').replace(/,/g, " ");
      let row = `${t.date},"${safeDesc}",${t.type === 'income' ? 'Pemasukan' : 'Pengeluaran'},${t.category || 'Lainnya'},${t.amount},"${safeNotes}"`;
      csvContent += row + "\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    const dateStr = new Date().toISOString().slice(0,10);
    link.setAttribute("download", `mydompet_export_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function updateCharts() {
    if (categoryChartCanvas && trendChartCanvas) {
      updateCategoryChart();
      updateTrendChart();
    }
  }

  function updateCategoryChart() {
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
        labels: labels,
        datasets: [{
          data: data,
          backgroundColor: [
            'rgba(251, 146, 60, 0.8)',
            'rgba(59, 130, 246, 0.8)',
            'rgba(168, 85, 247, 0.8)',
            'rgba(236, 72, 153, 0.8)',
            'rgba(239, 68, 68, 0.8)',
            'rgba(34, 197, 94, 0.8)',
            'rgba(6, 182, 212, 0.8)',
            'rgba(107, 114, 128, 0.8)'
          ],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: { color: '#e5e7eb', font: { size: 11 } }
          }
        }
      }
    });
  }

  function updateTrendChart() {
    const last7Days = [];
    const today = new Date();
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      last7Days.push(date.toISOString().split('T')[0]);
    }

    const incomeData = last7Days.map(date => {
      return transactions
        .filter(t => t.type === 'income' && t.date === date)
        .reduce((acc, t) => acc + Number(t.amount), 0);
    });

    const expenseData = last7Days.map(date => {
      return transactions
        .filter(t => t.type === 'expense' && t.date === date)
        .reduce((acc, t) => acc + Number(t.amount), 0);
    });

    if (trendChart) trendChart.destroy();

    trendChart = new Chart(trendChartCanvas, {
      type: 'line',
      data: {
        labels: last7Days.map(d => {
          const date = new Date(d);
          return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
        }),
        datasets: [
          {
            label: 'Pemasukan',
            data: incomeData,
            borderColor: 'rgb(34, 197, 94)',
            backgroundColor: 'rgba(34, 197, 94, 0.1)',
            tension: 0.4,
            fill: true
          },
          {
            label: 'Pengeluaran',
            data: expenseData,
            borderColor: 'rgb(239, 68, 68)',
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            tension: 0.4,
            fill: true
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            labels: { color: '#e5e7eb', font: { size: 12 } }
          }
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

  $: if (transactions.length > 0) {
    updateCharts();
  }
</script>

<div class="max-w-7xl mx-auto space-y-6">
  
  <!-- Header -->
  <div class="bg-white/10 backdrop-blur-2xl p-6 rounded-3xl shadow-2xl border border-white/20">
    <div class="flex justify-between items-center">
      <h2 class="text-3xl font-bold bg-gradient-to-r from-cyan-300 to-purple-400 bg-clip-text text-transparent drop-shadow">
        MyDompet
      </h2>
      <div class="flex gap-2">
        <button on:click={openGoalsModal} class="flex items-center gap-2 bg-green-600/20 hover:bg-green-600/30 border border-green-500/30 backdrop-blur-md px-4 py-2 rounded-xl text-sm transition font-medium text-green-300 hover:text-green-100">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
            <path fill-rule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm9.707 5.707a1 1 0 00-1.414-1.414L9 12.586l-1.293-1.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
          </svg>
          Goals
        </button>
        <button on:click={openRecurringModal} class="flex items-center gap-2 bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/30 backdrop-blur-md px-4 py-2 rounded-xl text-sm transition font-medium text-purple-300 hover:text-purple-100">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clip-rule="evenodd" />
          </svg>
          Berulang
        </button>
        <button on:click={downloadCSV} class="flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/20 backdrop-blur-md px-4 py-2 rounded-xl text-sm transition font-medium text-cyan-300 hover:text-cyan-100">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clip-rule="evenodd" />
          </svg>
          Export
        </button>
      </div>
    </div>
  </div>

  <!-- Balance Card -->
  <div class="relative p-[1px] rounded-2xl bg-gradient-to-br from-cyan-500/50 via-purple-500/50 to-pink-500/50">
    <div class="bg-[#1e293b]/90 backdrop-blur-xl p-6 rounded-2xl">
      <p class="text-sm text-gray-300 mb-1 tracking-wider uppercase font-medium">Total Saldo</p>
      <h1 class="text-4xl md:text-5xl font-extrabold tracking-tight text-white drop-shadow-lg mb-6">{formatIDR(balance)}</h1>
      
      <div class="grid grid-cols-2 gap-4">
        <div class="bg-green-500/20 border border-green-500/30 p-4 rounded-xl backdrop-blur-md">
          <p class="text-xs text-green-200 mb-1">Pemasukan</p>
          <p class="font-bold text-xl text-green-400">{formatIDR(totalIncome)}</p>
        </div>
        <div class="bg-red-500/20 border border-red-500/30 p-4 rounded-xl backdrop-blur-md">
          <p class="text-xs text-red-200 mb-1">Pengeluaran</p>
          <p class="font-bold text-xl text-red-400">{formatIDR(totalExpense)}</p>
        </div>
      </div>
    </div>
  </div>

  <!-- Budget Tracker -->
  <div class="bg-white/10 backdrop-blur-2xl p-6 rounded-3xl shadow-2xl border border-white/20">
    <h3 class="text-lg font-bold text-white mb-4">Budget Bulanan</h3>
    <div class="flex gap-3 mb-4">
      <input 
        bind:value={monthlyBudget} 
        type="number" 
        placeholder="Target budget bulanan" 
        class="flex-1 p-3 border border-white/10 rounded-xl bg-white/5 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:outline-none"
      />
      <button on:click={saveBudget} class="px-6 py-3 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white rounded-xl font-bold transition">
        Simpan
      </button>
    </div>
    
    {#if monthlyBudget > 0}
      <div class="space-y-2">
        <div class="flex justify-between text-sm">
          <span class="text-gray-300">{formatIDR(budgetUsed)} dari {formatIDR(monthlyBudget)}</span>
          <span class="{budgetPercentage > 100 ? 'text-red-400' : budgetPercentage > 80 ? 'text-yellow-400' : 'text-green-400'} font-bold">
            {budgetPercentage.toFixed(1)}%
          </span>
        </div>
        <div class="w-full bg-gray-700 rounded-full h-3 overflow-hidden">
          <div 
            class="h-full transition-all duration-500 {budgetPercentage > 100 ? 'bg-red-500' : budgetPercentage > 80 ? 'bg-yellow-500' : 'bg-green-500'}"
            style="width: {Math.min(budgetPercentage, 100)}%"
          ></div>
        </div>
      </div>
    {/if}
  </div>

  <!-- Financial Insights -->
  {#if insights.length > 0}
    <div class="bg-white/10 backdrop-blur-2xl p-6 rounded-3xl shadow-2xl border border-white/20">
      <div class="flex justify-between items-center mb-4">
        <h3 class="text-lg font-bold text-white">Smart Insights</h3>
        <span class="text-xs text-gray-400">{insights.length} analisa</span>
      </div>
      
      <div class="space-y-3">
        {#each insights as insight}
          <div class="p-4 rounded-xl border {
            insight.type === 'warning' ? 'bg-red-500/10 border-red-500/30' :
            insight.type === 'caution' ? 'bg-yellow-500/10 border-yellow-500/30' :
            insight.type === 'success' ? 'bg-green-500/10 border-green-500/30' :
            insight.type === 'tip' ? 'bg-blue-500/10 border-blue-500/30' :
            'bg-purple-500/10 border-purple-500/30'
          }">
            <div class="flex items-start gap-3">
              <span class="text-2xl">{insight.icon}</span>
              <div class="flex-1">
                <h4 class="font-bold text-white text-sm mb-1">{insight.title}</h4>
                <p class="text-xs {
                  insight.type === 'warning' ? 'text-red-200' :
                  insight.type === 'caution' ? 'text-yellow-200' :
                  insight.type === 'success' ? 'text-green-200' :
                  insight.type === 'tip' ? 'text-blue-200' :
                  'text-purple-200'
                }">{insight.message}</p>
              </div>
            </div>
          </div>
        {/each}
      </div>
    </div>
  {/if}

  <!-- Savings Goals -->
  {#if savingsGoals.length > 0}
    <div class="bg-white/10 backdrop-blur-2xl p-6 rounded-3xl shadow-2xl border border-white/20">
      <div class="flex justify-between items-center mb-4">
        <h3 class="text-lg font-bold text-white">Savings Goals</h3>
        <button on:click={openGoalsModal} class="text-xs text-green-400 hover:text-green-300">+ Tambah</button>
      </div>
      
      <div class="space-y-4">
        {#each savingsGoals as goal}
          {@const progress = (Number(goal.current) / Number(goal.target)) * 100}
          {@const daysLeft = getDaysUntilDeadline(goal.deadline)}
          <div class="p-4 bg-white/5 rounded-xl border border-white/10">
            <div class="flex justify-between items-start mb-2">
              <div class="flex-1">
                <h4 class="font-bold text-white text-sm">{goal.name}</h4>
                {#if goal.deadline}
                  <p class="text-xs {daysLeft < 0 ? 'text-red-400' : daysLeft < 30 ? 'text-yellow-400' : 'text-gray-400'}">
                    {#if daysLeft < 0}
                      Terlewat {Math.abs(daysLeft)} hari
                    {:else if daysLeft === 0}
                      Deadline hari ini!
                    {:else}
                      {daysLeft} hari lagi
                    {/if}
                  </p>
                {/if}
              </div>
              <div class="flex gap-1">
                <button on:click={() => openEditGoal(goal)} class="p-1.5 hover:bg-white/10 rounded-lg transition text-cyan-400">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                  </svg>
                </button>
                <button on:click={() => deleteGoal(goal.id)} class="p-1.5 hover:bg-white/10 rounded-lg transition text-red-400">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path fill-rule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clip-rule="evenodd" />
                  </svg>
                </button>
              </div>
            </div>
            
            <div class="space-y-2">
              <div class="flex justify-between text-xs">
                <span class="text-gray-300">{formatIDR(goal.current)} / {formatIDR(goal.target)}</span>
                <span class="{progress >= 100 ? 'text-green-400' : progress >= 75 ? 'text-cyan-400' : 'text-gray-400'} font-bold">
                  {progress.toFixed(0)}%
                </span>
              </div>
              <div class="w-full bg-gray-700 rounded-full h-2.5 overflow-hidden">
                <div 
                  class="h-full transition-all duration-500 {progress >= 100 ? 'bg-green-500' : progress >= 75 ? 'bg-cyan-500' : 'bg-blue-500'}"
                  style="width: {Math.min(progress, 100)}%"
                ></div>
              </div>
              {#if progress < 100}
                <div class="flex gap-2 mt-2">
                  <input 
                    type="number" 
                    placeholder="Tambah nominal"
                    class="flex-1 text-xs p-2 border border-white/10 rounded-lg bg-white/5 text-white placeholder-gray-400 focus:ring-2 focus:ring-green-500 focus:outline-none"
                    on:keypress={(e) => {
                      if (e.key === 'Enter' && e.target.value) {
                        addToGoal(goal.id, e.target.value);
                        e.target.value = '';
                      }
                    }}
                  />
                </div>
              {:else}
                <p class="text-xs text-green-400 font-bold mt-2 text-center">Goal Tercapai!</p>
              {/if}
            </div>
          </div>
        {/each}
      </div>
    </div>
  {/if}

  <!-- AI Spending Prediction -->
  {#if spendingPrediction}
    <div class="bg-gradient-to-br from-purple-600/10 to-pink-600/10 backdrop-blur-2xl p-6 rounded-3xl shadow-2xl border border-purple-500/30">
      <div class="flex items-center gap-2 mb-4">
        <span class="text-2xl">🤖</span>
        <h3 class="text-lg font-bold text-white">AI Spending Prediction</h3>
      </div>
      
      <div class="space-y-3">
        <div>
          <p class="text-sm text-gray-400 mb-1">Prediksi Pengeluaran Bulan Depan</p>
          <p class="text-3xl font-bold text-white">{formatIDR(spendingPrediction.amount)}</p>
        </div>
        
        <div class="grid grid-cols-2 gap-3">
          <div class="bg-white/5 p-3 rounded-xl">
            <p class="text-xs text-gray-400 mb-1">Confidence</p>
            <p class="text-sm font-bold {
              spendingPrediction.confidence === 'high' ? 'text-green-400' :
              spendingPrediction.confidence === 'medium' ? 'text-yellow-400' :
              'text-orange-400'
            }">{spendingPrediction.confidence.toUpperCase()}</p>
          </div>
          <div class="bg-white/5 p-3 rounded-xl">
            <p class="text-xs text-gray-400 mb-1">Trend</p>
            <p class="text-sm font-bold {
              spendingPrediction.trend === 'increasing' ? 'text-red-400' :
              spendingPrediction.trend === 'decreasing' ? 'text-green-400' :
              'text-blue-400'
            }">
              {spendingPrediction.trend === 'increasing' ? '↗️ NAIK' :
               spendingPrediction.trend === 'decreasing' ? '↘️ TURUN' : '→ STABIL'}
            </p>
          </div>
        </div>
        
        <p class="text-xs text-gray-400">
          Based on 6 months historical data. Avg: {formatIDR(spendingPrediction.historicalAvg)}
        </p>
      </div>
    </div>
  {/if}

  <!-- Bill Reminders -->
  {#if upcomingBills.length > 0}
    <div class="bg-gradient-to-br from-orange-600/10 to-red-600/10 backdrop-blur-2xl p-6 rounded-3xl shadow-2xl border border-orange-500/30">
      <div class="flex items-center gap-2 mb-4">
        <span class="text-2xl">🔔</span>
        <h3 class="text-lg font-bold text-white">Upcoming Bills</h3>
        <span class="ml-auto bg-orange-500/30 text-orange-300 text-xs font-bold px-2 py-1 rounded-full">
          {upcomingBills.length} tagihan
        </span>
      </div>
      
      <div class="space-y-2">
        {#each upcomingBills as bill}
          <div class="bg-white/5 p-3 rounded-xl border border-white/10">
            <div class="flex justify-between items-start">
              <div class="flex-1">
                <p class="text-sm font-bold text-white">{bill.desc}</p>
                <p class="text-xs text-gray-400">{formatIDR(bill.amount)}</p>
              </div>
              <div class="text-right">
                <p class="text-xs {bill.daysUntil === 0 ? 'text-red-400' : bill.daysUntil === 1 ? 'text-orange-400' : 'text-yellow-400'} font-bold">
                  {bill.daysUntil === 0 ? 'HARI INI!' : 
                   bill.daysUntil === 1 ? 'BESOK' : 
                   `${bill.daysUntil} HARI`}
                </p>
                <p class="text-xs text-gray-500">{bill.nextDue}</p>
              </div>
            </div>
          </div>
        {/each}
      </div>
    </div>
  {/if}

  <!-- Add Transaction Form -->
  <div class="bg-white/10 backdrop-blur-2xl p-6 rounded-3xl shadow-2xl border border-white/20">
    <h3 class="text-lg font-bold text-white mb-4">Tambah Transaksi</h3>
    <form on:submit|preventDefault={addTransaction} class="grid grid-cols-1 md:grid-cols-2 gap-3">
      <select bind:value={type} class="p-3 border border-white/10 rounded-xl bg-white/5 text-white focus:ring-2 focus:ring-purple-500 focus:outline-none">
        <option value="expense" class="text-gray-900">Pengeluaran</option>
        <option value="income" class="text-gray-900">Pemasukan</option>
      </select>
      
      <select bind:value={category} class="p-3 border border-white/10 rounded-xl bg-white/5 text-white focus:ring-2 focus:ring-purple-500 focus:outline-none">
        {#each categories as cat}
          <option value={cat} class="text-gray-900">{cat}</option>
        {/each}
      </select>
      
      <input bind:value={amount} type="number" placeholder="Nominal" class="p-3 border border-white/10 rounded-xl bg-white/5 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:outline-none" required />
      <input bind:value={desc} type="text" placeholder="Keterangan" class="p-3 border border-white/10 rounded-xl bg-white/5 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:outline-none" required />
      <input bind:value={notes} type="text" placeholder="Catatan (opsional)" class="md:col-span-2 p-3 border border-white/10 rounded-xl bg-white/5 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:outline-none" />
      
      <button disabled={loading} type="submit" class="md:col-span-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white py-3 rounded-xl font-bold shadow-lg shadow-purple-500/30 transition-all active:scale-[0.98]">
        {loading ? 'Menyimpan...' : 'Tambah Transaksi'}
      </button>
    </form>
  </div>

  <!-- Charts -->
  <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
    <div class="bg-white/10 backdrop-blur-2xl p-6 rounded-3xl shadow-2xl border border-white/20">
      <h3 class="text-lg font-bold text-white mb-4">Pengeluaran per Kategori</h3>
      <div class="h-64">
        <canvas bind:this={categoryChartCanvas}></canvas>
      </div>
    </div>
    
    <div class="bg-white/10 backdrop-blur-2xl p-6 rounded-3xl shadow-2xl border border-white/20">
      <h3 class="text-lg font-bold text-white mb-4">Tren 7 Hari Terakhir</h3>
      <div class="h-64">
        <canvas bind:this={trendChartCanvas}></canvas>
      </div>
    </div>
  </div>

  <!-- Filters -->
  <div class="bg-white/10 backdrop-blur-2xl p-6 rounded-3xl shadow-2xl border border-white/20">
    <h3 class="text-lg font-bold text-white mb-4">Filter & Pencarian</h3>
    <div class="grid grid-cols-1 md:grid-cols-4 gap-3">
      <input 
        bind:value={searchQuery} 
        type="text" 
        placeholder="Cari transaksi..." 
        class="p-3 border border-white/10 rounded-xl bg-white/5 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:outline-none"
      />
      
      <select bind:value={dateFilter} class="p-3 border border-white/10 rounded-xl bg-white/5 text-white focus:ring-2 focus:ring-purple-500 focus:outline-none">
        <option value="all" class="text-gray-900">Semua Tanggal</option>
        <option value="today" class="text-gray-900">Hari Ini</option>
        <option value="week" class="text-gray-900">7 Hari Terakhir</option>
        <option value="month" class="text-gray-900">Bulan Ini</option>
      </select>
      
      <select bind:value={filterType} class="p-3 border border-white/10 rounded-xl bg-white/5 text-white focus:ring-2 focus:ring-purple-500 focus:outline-none">
        <option value="all" class="text-gray-900">Semua Tipe</option>
        <option value="income" class="text-gray-900">Pemasukan</option>
        <option value="expense" class="text-gray-900">Pengeluaran</option>
      </select>
      
      <select bind:value={filterCategory} class="p-3 border border-white/10 rounded-xl bg-white/5 text-white focus:ring-2 focus:ring-purple-500 focus:outline-none">
        <option value="all" class="text-gray-900">Semua Kategori</option>
        {#each categories as cat}
          <option value={cat} class="text-gray-900">{cat}</option>
        {/each}
      </select>
    </div>
  </div>

  <!-- Transaction List -->
  <div class="bg-white/10 backdrop-blur-2xl p-6 rounded-3xl shadow-2xl border border-white/20">
    <h3 class="font-bold text-xl text-white mb-4">Riwayat Transaksi ({filteredTransactions.length})</h3>
    <div class="overflow-x-auto rounded-2xl border border-white/10 bg-white/5">
      <table class="w-full text-left text-sm text-gray-300">
        <thead class="text-xs uppercase bg-white/10 text-gray-200 font-semibold tracking-wider">
          <tr>
            <th scope="col" class="px-6 py-4">Tanggal</th>
            <th scope="col" class="px-6 py-4">Keterangan</th>
            <th scope="col" class="px-6 py-4">Kategori</th>
            <th scope="col" class="px-6 py-4">Tipe</th>
            <th scope="col" class="px-6 py-4 text-right">Nominal</th>
            <th scope="col" class="px-6 py-4 text-center">Aksi</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-white/10">
          {#if filteredTransactions.length === 0}
            <tr>
              <td colspan="6" class="px-6 py-8 text-center text-gray-400 italic">
                {searchQuery || filterType !== 'all' || filterCategory !== 'all' || dateFilter !== 'all' 
                  ? 'Tidak ada transaksi yang sesuai filter' 
                  : 'Belum ada data, mulai catat sekarang!'}
              </td>
            </tr>
          {/if}
          {#each filteredTransactions.slice().reverse() as t (t.id)}
            <tr class="hover:bg-white/5 transition-colors duration-200">
              <td class="px-6 py-4 whitespace-nowrap font-medium">{t.date}</td>
              <td class="px-6 py-4">
                <div>{t.desc}</div>
                {#if t.notes}
                  <div class="text-xs text-gray-400 mt-1">{t.notes}</div>
                {/if}
              </td>
              <td class="px-6 py-4">
                <span class="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full border {categoryColors[t.category || 'Lainnya']}">
                  {t.category || 'Lainnya'}
                </span>
              </td>
              <td class="px-6 py-4">
                <span class="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full {t.type === 'income' ? 'bg-green-400/20 text-green-300 border border-green-400/30' : 'bg-red-400/20 text-red-300 border border-red-400/30'}">
                  {t.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}
                </span>
              </td>
              <td class="px-6 py-4 text-right font-bold whitespace-nowrap {t.type === 'income' ? 'text-green-400' : 'text-red-400'}">
                {t.type === 'income' ? '+' : '-'}{formatIDR(t.amount)}
              </td>
              <td class="px-6 py-4">
                <div class="flex gap-2 justify-center">
                  <button on:click={() => openEditModal(t)} class="p-2 hover:bg-white/10 rounded-lg transition text-cyan-400 hover:text-cyan-300">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                    </svg>
                  </button>
                  <button on:click={() => deleteTransaction(t.id)} class="p-2 hover:bg-white/10 rounded-lg transition text-red-400 hover:text-red-300">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                      <path fill-rule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clip-rule="evenodd" />
                    </svg>
                  </button>
                </div>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </div>
</div>

<!-- Edit Modal -->
{#if showEditModal && editingTransaction}
  <div class="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" on:click={() => showEditModal = false}>
    <div class="bg-[#1e293b] border border-white/20 rounded-2xl p-6 max-w-md w-full" on:click|stopPropagation>
      <h3 class="text-xl font-bold text-white mb-4">Edit Transaksi</h3>
      
      <div class="space-y-3">
        <select bind:value={editingTransaction.type} class="w-full p-3 border border-white/10 rounded-xl bg-white/5 text-white focus:ring-2 focus:ring-purple-500 focus:outline-none">
          <option value="expense" class="text-gray-900">Pengeluaran</option>
          <option value="income" class="text-gray-900">Pemasukan</option>
        </select>
        
        <select bind:value={editingTransaction.category} class="w-full p-3 border border-white/10 rounded-xl bg-white/5 text-white focus:ring-2 focus:ring-purple-500 focus:outline-none">
          {#each categories as cat}
            <option value={cat} class="text-gray-900">{cat}</option>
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
  <div class="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" on:click={() => showRecurringModal = false}>
    <div class="bg-[#1e293b] border border-white/20 rounded-2xl p-6 max-w-md w-full" on:click|stopPropagation>
      <h3 class="text-xl font-bold text-white mb-4">{editingRecurring ? 'Edit' : 'Tambah'} Transaksi Berulang</h3>
      
      <div class="space-y-3">
        <select bind:value={newRecurring.type} class="w-full p-3 border border-white/10 rounded-xl bg-white/5 text-white focus:ring-2 focus:ring-purple-500 focus:outline-none">
          <option value="expense" class="text-gray-900">Pengeluaran</option>
          <option value="income" class="text-gray-900">Pemasukan</option>
        </select>
        
        <select bind:value={newRecurring.category} class="w-full p-3 border border-white/10 rounded-xl bg-white/5 text-white focus:ring-2 focus:ring-purple-500 focus:outline-none">
          {#each categories as cat}
            <option value={cat} class="text-gray-900">{cat}</option>
          {/each}
        </select>
        
        <input bind:value={newRecurring.amount} type="number" placeholder="Nominal" class="w-full p-3 border border-white/10 rounded-xl bg-white/5 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:outline-none" />
        <input bind:value={newRecurring.desc} type="text" placeholder="Keterangan (contoh: Gaji Bulanan)" class="w-full p-3 border border-white/10 rounded-xl bg-white/5 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:outline-none" />
        
        <select bind:value={newRecurring.frequency} class="w-full p-3 border border-white/10 rounded-xl bg-white/5 text-white focus:ring-2 focus:ring-purple-500 focus:outline-none">
          <option value="daily" class="text-gray-900">Harian</option>
          <option value="weekly" class="text-gray-900">Mingguan</option>
          <option value="monthly" class="text-gray-900">Bulanan</option>
        </select>
        
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="text-xs text-gray-400 mb-1 block">Mulai</label>
            <input bind:value={newRecurring.startDate} type="date" class="w-full p-3 border border-white/10 rounded-xl bg-white/5 text-white focus:ring-2 focus:ring-purple-500 focus:outline-none" />
          </div>
          <div>
            <label class="text-xs text-gray-400 mb-1 block">Berakhir (opsional)</label>
            <input bind:value={newRecurring.endDate} type="date" class="w-full p-3 border border-white/10 rounded-xl bg-white/5 text-white focus:ring-2 focus:ring-purple-500 focus:outline-none" />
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
                        <span class="text-green-400">• Terakhir: {recurring.lastGenerated}</span>
                      {/if}
                    </p>
                  </div>
                  <div class="flex gap-1">
                    <button on:click={() => openEditRecurring(recurring)} class="p-1.5 hover:bg-white/10 rounded-lg transition text-cyan-400">
                      <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                      </svg>
                    </button>
                    <button on:click={() => deleteRecurring(recurring.id)} class="p-1.5 hover:bg-white/10 rounded-lg transition text-red-400">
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
  <div class="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" on:click={() => showGoalsModal = false}>
    <div class="bg-[#1e293b] border border-white/20 rounded-2xl p-6 max-w-md w-full" on:click|stopPropagation>
      <h3 class="text-xl font-bold text-white mb-4">{editingGoal ? 'Edit' : 'Tambah'} Savings Goal</h3>
      
      <div class="space-y-3">
        <input bind:value={newGoal.name} type="text" placeholder="Nama Goal (contoh: Liburan Bali)" class="w-full p-3 border border-white/10 rounded-xl bg-white/5 text-white placeholder-gray-400 focus:ring-2 focus:ring-green-500 focus:outline-none" />
        <input bind:value={newGoal.target} type="number" placeholder="Target Nominal" class="w-full p-3 border border-white/10 rounded-xl bg-white/5 text-white placeholder-gray-400 focus:ring-2 focus:ring-green-500 focus:outline-none" />
        
        {#if editingGoal}
          <input bind:value={newGoal.current} type="number" placeholder="Progress Saat Ini" class="w-full p-3 border border-white/10 rounded-xl bg-white/5 text-white placeholder-gray-400 focus:ring-2 focus:ring-green-500 focus:outline-none" />
        {/if}
        
        <div>
          <label class="text-xs text-gray-400 mb-1 block">Deadline (opsional)</label>
          <input bind:value={newGoal.deadline} type="date" class="w-full p-3 border border-white/10 rounded-xl bg-white/5 text-white focus:ring-2 focus:ring-green-500 focus:outline-none" />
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

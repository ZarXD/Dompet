<script>
  import { onMount } from 'svelte';

  let transactions = [];
  let desc = '';
  let amount = '';
  let type = 'expense';
  let loading = false;

  // Reactive statements
  $: totalIncome = transactions.filter(t => t.type === 'income').reduce((acc, t) => acc + Number(t.amount), 0);
  $: totalExpense = transactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + Number(t.amount), 0);
  $: balance = totalIncome - totalExpense;

  const formatIDR = (num) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num);

  onMount(async () => {
    await fetchTransactions();
  });

  async function fetchTransactions() {
    const res = await fetch('/api/transaksi');
    // Handle kalau array kosong/error biar gak crash
    if (res.ok) {
        const data = await res.json();
        transactions = Array.isArray(data) ? data : [];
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
      body: JSON.stringify({ desc, amount, type })
    });
    if (res.ok) {
      await fetchTransactions(); 
      desc = ''; amount = '';
    }
    loading = false;
  }

  function downloadCSV() {
    if (transactions.length === 0) return alert("Belum ada data buat diexport bro!");

    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Tanggal,Keterangan,Tipe,Nominal (IDR)\n";

    transactions.forEach(t => {
      let safeDesc = t.desc.replace(/,/g, " "); 
      // PERHATIKAN TANDA KUTIP MIRING (BACKTICK) DI BAWAH INI
      let row = `${t.date},"${safeDesc}",${t.type === 'income' ? 'Pemasukan' : 'Pengeluaran'},${t.amount}`;
      csvContent += row + "\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    const dateStr = new Date().toISOString().slice(0,10);
    link.setAttribute("download", `dompet_kilat_export_${dateStr}.csv`); // Ini juga pake backtick
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

</script>

<div class="max-w-4xl mx-auto bg-white/10 backdrop-blur-2xl p-6 md:p-8 rounded-3xl shadow-2xl border border-white/20 relative overflow-hidden">
  
  <div class="absolute top-0 left-0 w-full h-1/2 bg-gradient-to-b from-white/10 to-transparent pointer-events-none"></div>

  <div class="flex justify-between items-center mb-8 relative z-10">
    <h2 class="text-3xl font-bold bg-gradient-to-r from-cyan-300 to-purple-400 bg-clip-text text-transparent drop-shadow">
      🧊 Dompet Liquid
    </h2>
    <button on:click={downloadCSV} class="flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/20 backdrop-blur-md px-4 py-2 rounded-xl text-sm transition font-medium text-cyan-300 hover:text-cyan-100">
      <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
        <path fill-rule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clip-rule="evenodd" />
      </svg>
      Export CSV
    </button>
  </div>

  <div class="relative mb-8 p-[1px] rounded-2xl bg-gradient-to-br from-cyan-500/50 via-purple-500/50 to-pink-500/50">
    <div class="bg-[#1e293b]/80 backdrop-blur-xl p-6 rounded-2xl relative overflow-hidden">
      <div class="absolute -top-[50%] -left-[50%] w-[200%] h-[200%] bg-gradient-to-br from-white/10 via-transparent to-transparent rotate-12 pointer-events-none"></div>
      
      <p class="text-sm text-gray-300 mb-1 tracking-wider uppercase font-medium">Total Saldo</p>
      <h1 class="text-4xl md:text-5xl font-extrabold tracking-tight text-white drop-shadow-lg">{formatIDR(balance)}</h1>
      
      <div class="flex gap-4 mt-6">
        <div class="flex-1 bg-green-500/20 border border-green-500/30 p-3 rounded-xl backdrop-blur-md">
          <p class="text-xs text-green-200 mb-1">Pemasukan</p>
          <p class="font-bold text-lg text-green-400">{formatIDR(totalIncome)}</p>
        </div>
        <div class="flex-1 bg-red-500/20 border border-red-500/30 p-3 rounded-xl backdrop-blur-md">
          <p class="text-xs text-red-200 mb-1">Pengeluaran</p>
          <p class="font-bold text-lg text-red-400">{formatIDR(totalExpense)}</p>
        </div>
      </div>
    </div>
  </div>

  <form on:submit|preventDefault={addTransaction} class="grid grid-cols-1 md:grid-cols-4 gap-3 mb-8 p-4 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-md">
    <select bind:value={type} class="p-3 border border-white/10 rounded-xl bg-white/5 text-white focus:ring-2 focus:ring-purple-500 focus:outline-none backdrop-blur-lg appearance-none cursor-pointer">
      <option value="expense" class="text-gray-900">💸 Pengeluaran</option>
      <option value="income" class="text-gray-900">💰 Pemasukan</option>
    </select>
    <input bind:value={amount} type="number" placeholder="Nominal" class="md:col-span-1 p-3 border border-white/10 rounded-xl bg-white/5 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:outline-none backdrop-blur-lg" required />
    <input bind:value={desc} type="text" placeholder="Keterangan..." class="md:col-span-2 p-3 border border-white/10 rounded-xl bg-white/5 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:outline-none backdrop-blur-lg" required />
    
    <button disabled={loading} type="submit" class="md:col-span-4 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white py-3 rounded-xl font-bold shadow-lg shadow-purple-500/30 transition-all active:scale-[0.98]">
      {loading ? 'Menyimpan...' : '✨ Tambah Transaksi'}
    </button>
  </form>

  <h3 class="font-bold text-xl text-white mb-4 px-2">Riwayat Transaksi</h3>
  <div class="overflow-x-auto rounded-2xl border border-white/10 bg-white/5 backdrop-blur-md">
    <table class="w-full text-left text-sm text-gray-300">
      <thead class="text-xs uppercase bg-white/10 text-gray-200 font-semibold tracking-wider">
        <tr>
          <th scope="col" class="px-6 py-4">Tanggal</th>
          <th scope="col" class="px-6 py-4">Keterangan</th>
          <th scope="col" class="px-6 py-4">Tipe</th>
          <th scope="col" class="px-6 py-4 text-right">Nominal</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-white/10">
        {#if transactions.length === 0}
          <tr>
            <td colspan="4" class="px-6 py-8 text-center text-gray-400 italic">
              Belum ada data, mulai catat sekarang!
            </td>
          </tr>
        {/if}
        {#each transactions.slice().reverse() as t (t.id)}
          <tr class="hover:bg-white/5 transition-colors duration-200">
            <td class="px-6 py-4 whitespace-nowrap font-medium">{t.date}</td>
            <td class="px-6 py-4">{t.desc}</td>
            <td class="px-6 py-4">
              <span class="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full {t.type === 'income' ? 'bg-green-400/20 text-green-300 border border-green-400/30' : 'bg-red-400/20 text-red-300 border border-red-400/30'}">
                {t.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}
              </span>
            </td>
            <td class="px-6 py-4 text-right font-bold whitespace-nowrap {t.type === 'income' ? 'text-green-400' : 'text-red-400'}">
              {t.type === 'income' ? '+' : '-'}{formatIDR(t.amount)}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
</div>

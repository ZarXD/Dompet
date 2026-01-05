<script>
  import { formatIDR } from '../utils/formatters.js';
  
  export let balance = 0;
  export let totalIncome = 0;
  export let totalExpense = 0;
</script>

<div class="relative p-[1px] rounded-2xl bg-gradient-to-br from-cyan-500/50 via-purple-500/50 to-pink-500/50">
  <div class="bg-[#1e293b]/90 backdrop-blur-xl p-4 md:p-6 rounded-2xl">
    <p class="text-xs md:text-sm text-gray-300 mb-1 tracking-wider uppercase font-medium">Total Saldo</p>
    <h1 class="text-3xl md:text-5xl font-extrabold tracking-tight text-white drop-shadow-lg mb-4 md:mb-6 break-words">
      {formatIDR(balance)}
    </h1>
    
    <div class="grid grid-cols-2 gap-3 md:gap-4">
      <div class="bg-green-500/20 border border-green-500/30 p-3 md:p-4 rounded-xl backdrop-blur-md">
        <p class="text-xs text-green-200 mb-1">Pemasukan</p>
        <p class="font-bold text-base md:text-xl text-green-400 break-words">{formatIDR(totalIncome)}</p>
      </div>
      <div class="bg-red-500/20 border border-red-500/30 p-3 md:p-4 rounded-xl backdrop-blur-md">
        <p class="text-xs text-red-200 mb-1">Pengeluaran</p>
        <p class="font-bold text-base md:text-xl text-red-400 break-words">{formatIDR(totalExpense)}</p>
      </div>
    </div>
  </div>
</div>

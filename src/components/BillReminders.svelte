<script>
  import { formatIDR, formatDateShort } from '../utils/formatters.js';
  
  export let upcomingBills = [];
</script>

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
              <p class="text-xs text-gray-500">{formatDateShort(bill.nextDue)}</p>
            </div>
          </div>
        </div>
      {/each}
    </div>
  </div>
{/if}

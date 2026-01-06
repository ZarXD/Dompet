<script>
  import { createEventDispatcher } from 'svelte';
  import { calculateBudgetPercentage } from '../utils/calculations.js';
  import { formatIDR } from '../utils/formatters.js';
  import { Target, Check } from 'lucide-svelte';
  
  export let monthlyBudget = 0;
  export let budgetUsed = 0;
  
  const dispatch = createEventDispatcher();
  
  let budgetInput = monthlyBudget;
  
  $: budgetPercentage = calculateBudgetPercentage(budgetUsed, monthlyBudget);
  
  function handleSaveBudget() {
    dispatch('saveBudget', budgetInput);
  }
</script>

<div class="bg-white/10 backdrop-blur-2xl p-4 md:p-6 rounded-3xl shadow-2xl border border-white/20">
  <div class="flex items-center gap-2 mb-4">
    <Target class="w-5 h-5 text-purple-400" />
    <h3 class="text-base md:text-lg font-bold text-white">Budget Bulanan</h3>
  </div>
  
  {#if monthlyBudget > 0}
    <!-- Budget already set - show status -->
    <div class="mb-4 p-3 bg-white/5 rounded-xl border border-white/10">
      <div class="flex items-center justify-between mb-2">
        <span class="text-sm text-gray-300">Target Budget:</span>
        <span class="text-base font-bold text-white">{formatIDR(monthlyBudget)}</span>
      </div>
      <button 
        on:click={() => monthlyBudget = 0}
        class="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
      >
        <Target class="w-3 h-3" />
        Ubah Budget
      </button>
    </div>
  {:else}
    <!-- No budget set - show input -->
    <div class="flex flex-col md:flex-row gap-3 mb-4">
      <input 
        bind:value={budgetInput} 
        type="number" 
        placeholder="Masukkan target budget" 
        class="flex-1 p-3 border border-white/10 rounded-xl bg-white/5 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:outline-none"
      />
      <button 
        on:click={handleSaveBudget}
        class="w-full md:w-auto px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white rounded-xl font-bold transition flex items-center justify-center gap-2"
      >
        <Check class="w-4 h-4" />
        Set
      </button>
    </div>
  {/if}
  
  {#if monthlyBudget > 0}
    <div class="space-y-2">
      <div class="flex justify-between text-sm">
        <span class="text-gray-300">Terpakai: {formatIDR(budgetUsed)}</span>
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

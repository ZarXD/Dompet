<script>
  import { createEventDispatcher } from 'svelte';
  
  export let upcomingBillsCount = 0;
  
  const dispatch = createEventDispatcher();
  let showMobileMenu = false;
</script>

<div class="bg-white/10 backdrop-blur-2xl p-4 md:p-6 rounded-3xl shadow-2xl border border-white/20">
  <div class="flex justify-between items-center">
    <h2 class="text-2xl md:text-3xl font-bold bg-gradient-to-r from-cyan-300 to-purple-400 bg-clip-text text-transparent drop-shadow">
      MyDompet
    </h2>
    
    <!-- Desktop Buttons -->
    <div class="hidden md:flex gap-2">
      <!-- Bill Reminder Badge -->
      {#if upcomingBillsCount > 0}
        <button class="relative flex items-center gap-2 bg-orange-600/20 hover:bg-orange-600/30 border border-orange-500/30 backdrop-blur-md px-4 py-2 rounded-xl text-sm transition font-medium text-orange-300 hover:text-orange-100">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" />
          </svg>
          <span class="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
            {upcomingBillsCount}
          </span>
        </button>
      {/if}
      
      <button on:click={() => dispatch('openGoals')} class="flex items-center gap-2 bg-green-600/20 hover:bg-green-600/30 border border-green-500/30 backdrop-blur-md px-4 py-2 rounded-xl text-sm transition font-medium text-green-300 hover:text-green-100">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
          <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
          <path fill-rule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm9.707 5.707a1 1 0 00-1.414-1.414L9 12.586l-1.293-1.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
        </svg>
        Goals
      </button>
      
      <button on:click={() => dispatch('openRecurring')} class="flex items-center gap-2 bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/30 backdrop-blur-md px-4 py-2 rounded-xl text-sm transition font-medium text-purple-300 hover:text-purple-100">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
          <path fill-rule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clip-rule="evenodd" />
        </svg>
        Berulang
      </button>
      
      <button on:click={() => dispatch('exportPDF')} class="flex items-center gap-2 bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 backdrop-blur-md px-4 py-2 rounded-xl text-sm transition font-medium text-blue-300 hover:text-blue-100">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
          <path fill-rule="evenodd" d="M6 2a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V7.414A2 2 0 0015.414 6L12 2.586A2 2 0 0010.586 2H6zm5 6a1 1 0 10-2 0v3.586l-1.293-1.293a1 1 0 10-1.414 1.414l3 3a1 1 0 001.414 0l3-3a1 1 0 00-1.414-1.414L11 11.586V8z" clip-rule="evenodd" />
        </svg>
        PDF
      </button>
      
      <button on:click={() => dispatch('exportCSV')} class="flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/20 backdrop-blur-md px-4 py-2 rounded-xl text-sm transition font-medium text-cyan-300 hover:text-cyan-100">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
          <path fill-rule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clip-rule="evenodd" />
        </svg>
        CSV
      </button>
    </div>
    
    <!-- Mobile Menu Button -->
    <button 
      on:click={() => showMobileMenu = !showMobileMenu}
      class="md:hidden p-2 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl transition"
      aria-label="Toggle menu"
    >
      <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
      </svg>
    </button>
  </div>
  
  <!-- Mobile Menu Dropdown -->
  {#if showMobileMenu}
    <div class="md:hidden mt-4 pt-4 border-t border-white/10 space-y-2">
      {#if upcomingBillsCount > 0}
        <button class="w-full flex items-center justify-between bg-orange-600/20 hover:bg-orange-600/30 border border-orange-500/30 p-3 rounded-xl text-sm transition font-medium text-orange-300">
          <span class="flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" />
            </svg>
            Bills
          </span>
          <span class="bg-red-500 text-white text-xs font-bold rounded-full h-6 w-6 flex items-center justify-center">
            {upcomingBillsCount}
          </span>
        </button>
      {/if}
      
      <button on:click={() => { dispatch('openGoals'); showMobileMenu = false; }} class="w-full flex items-center gap-2 bg-green-600/20 hover:bg-green-600/30 border border-green-500/30 p-3 rounded-xl text-sm transition font-medium text-green-300">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
          <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
          <path fill-rule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm9.707 5.707a1 1 0 00-1.414-1.414L9 12.586l-1.293-1.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
        </svg>
        Goals
      </button>
      
      <button on:click={() => { dispatch('openRecurring'); showMobileMenu = false; }} class="w-full flex items-center gap-2 bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/30 p-3 rounded-xl text-sm transition font-medium text-purple-300">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
          <path fill-rule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clip-rule="evenodd" />
        </svg>
        Berulang
      </button>
      
      <button on:click={() => { dispatch('exportPDF'); showMobileMenu = false; }} class="w-full flex items-center gap-2 bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 p-3 rounded-xl text-sm transition font-medium text-blue-300">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
          <path fill-rule="evenodd" d="M6 2a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V7.414A2 2 0 0015.414 6L12 2.586A2 2 0 0010.586 2H6zm5 6a1 1 0 10-2 0v3.586l-1.293-1.293a1 1 0 10-1.414 1.414l3 3a1 1 0 001.414 0l3-3a1 1 0 00-1.414-1.414L11 11.586V8z" clip-rule="evenodd" />
        </svg>
        Export PDF
      </button>
      
      <button on:click={() => { dispatch('exportCSV'); showMobileMenu = false; }} class="w-full flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/20 p-3 rounded-xl text-sm transition font-medium text-cyan-300">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
          <path fill-rule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clip-rule="evenodd" />
        </svg>
        Export CSV
      </button>
    </div>
  {/if}
</div>

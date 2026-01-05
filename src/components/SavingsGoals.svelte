<script>
  import { createEventDispatcher } from 'svelte';
  import { formatIDR } from '../utils/formatters.js';
  import { getDaysUntilDeadline } from '../utils/calculations.js';
  import { Pencil, Trash2 } from 'lucide-svelte';
  
  export let goals = [];
  
  const dispatch = createEventDispatcher();
</script>

{#if goals.length > 0}
  <div class="bg-white/10 backdrop-blur-2xl p-4 md:p-6 rounded-3xl shadow-2xl border border-white/20">
    <div class="flex justify-between items-center mb-4">
      <h3 class="text-base md:text-lg font-bold text-white">Savings Goals</h3>
      <button on:click={() => dispatch('openModal')} class="text-xs text-green-400 hover:text-green-300">+ Tambah</button>
    </div>
    
    <div class="space-y-4">
      {#each goals as goal}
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
              <button on:click={() => dispatch('edit', goal)} class="p-1.5 hover:bg-white/10 rounded-lg transition text-cyan-400" title="Edit">
                <Pencil class="h-4 w-4" />
              </button>
              <button on:click={() => dispatch('delete', goal.id)} class="p-1.5 hover:bg-white/10 rounded-lg transition text-red-400" title="Hapus">
                <Trash2 class="h-4 w-4" />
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
                      dispatch('addToGoal', { id: goal.id, amount: e.target.value });
                      e.target.value = '';
                    }
                  }}
                />
              </div>
            {:else}
              <p class="text-xs text-green-400 font-bold mt-2 text-center">🎉 Goal Tercapai!</p>
            {/if}
          </div>
        </div>
      {/each}
    </div>
  </div>
{/if}

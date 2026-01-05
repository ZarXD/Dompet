<script>
  import { AlertTriangle, Zap, Info, Target, TrendingUp, Lightbulb, AlertCircle } from 'lucide-svelte';
  
  export let insights = [];
  
  function getIcon(type) {
    switch(type) {
      case 'warning': return AlertTriangle;
      case 'caution': return Zap;
      case 'success': return Target;
      case 'tip': return Lightbulb;
      default: return Info;
    }
  }
</script>

{#if insights.length > 0}
  <div class="bg-white/10 backdrop-blur-2xl p-4 md:p-6 rounded-3xl shadow-2xl border border-white/20">
    <div class="flex justify-between items-center mb-4">
      <h3 class="text-base md:text-lg font-bold text-white">Smart Insights</h3>
      <span class="text-xs text-gray-400">{insights.length} analisa</span>
    </div>
    
    <div class="space-y-3">
      {#each insights as insight}
        {@const IconComponent = getIcon(insight.type)}
        <div class="p-4 rounded-xl border {
          insight.type === 'warning' ? 'bg-red-500/10 border-red-500/30' :
          insight.type === 'caution' ? 'bg-yellow-500/10 border-yellow-500/30' :
          insight.type === 'success' ? 'bg-green-500/10 border-green-500/30' :
          insight.type === 'tip' ? 'bg-blue-500/10 border-blue-500/30' :
          'bg-purple-500/10 border-purple-500/30'
        }">
          <div class="flex items-start gap-3">
            <svelte:component this={IconComponent} class="w-5 h-5 {
              insight.type === 'warning' ? 'text-red-400' :
              insight.type === 'caution' ? 'text-yellow-400' :
              insight.type === 'success' ? 'text-green-400' :
              insight.type === 'tip' ? 'text-blue-400' :
              'text-purple-400'
            }" />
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

<script>
  import { formatIDR } from '../utils/formatters.js';
  
  export let prediction = null;
</script>

{#if prediction}
  <div class="bg-gradient-to-br from-purple-600/10 to-pink-600/10 backdrop-blur-2xl p-6 rounded-3xl shadow-2xl border border-purple-500/30">
    <div class="flex items-center gap-2 mb-4">
      <span class="text-2xl">🤖</span>
      <h3 class="text-lg font-bold text-white">AI Spending Prediction</h3>
    </div>
    
    <div class="space-y-3">
      <div>
        <p class="text-sm text-gray-400 mb-1">Prediksi Pengeluaran Bulan Depan</p>
        <p class="text-3xl font-bold text-white">{formatIDR(prediction.amount)}</p>
      </div>
      
      <div class="grid grid-cols-2 gap-3">
        <div class="bg-white/5 p-3 rounded-xl">
          <p class="text-xs text-gray-400 mb-1">Confidence</p>
          <p class="text-sm font-bold {
            prediction.confidence === 'high' ? 'text-green-400' :
            prediction.confidence === 'medium' ? 'text-yellow-400' :
            'text-orange-400'
          }">{prediction.confidence.toUpperCase()}</p>
        </div>
        <div class="bg-white/5 p-3 rounded-xl">
          <p class="text-xs text-gray-400 mb-1">Trend</p>
          <p class="text-sm font-bold {
            prediction.trend === 'increasing' ? 'text-red-400' :
            prediction.trend === 'decreasing' ? 'text-green-400' :
            'text-blue-400'
          }">
            {prediction.trend === 'increasing' ? '↗️ NAIK' :
             prediction.trend === 'decreasing' ? '↘️ TURUN' : '→ STABIL'}
          </p>
        </div>
      </div>
      
      <p class="text-xs text-gray-400">
        Based on 6 months historical data. Avg: {formatIDR(prediction.historicalAvg)}
      </p>
    </div>
  </div>
{/if}

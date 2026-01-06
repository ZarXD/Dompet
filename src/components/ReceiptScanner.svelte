<script>
  import { createEventDispatcher } from 'svelte';
  import { createWorker } from 'tesseract.js';
  
  export let onClose = () => {};
  
  const dispatch = createEventDispatcher();
  
  let imageFile = null;
  let imagePreview = null;
  let isProcessing = false;
  let ocrResult = '';
  let extractedData = {
    amount: '',
    desc: '',
    category: 'Lainnya'
  };
  
  let worker = null;
  
  async function initOCR() {
    if (!worker) {
      worker = await createWorker('ind'); // Indonesian language
    }
  }
  
  function handleFileSelect(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file');
      return;
    }
    
    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('File too large! Max 5MB');
      return;
    }
    
    imageFile = file;
    
    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => {
      imagePreview = e.target.result;
    };
    reader.readAsDataURL(file);
  }
  
  async function processImage() {
    if (!imageFile) return;
    
    isProcessing = true;
    
    try {
      await initOCR();
      
      const { data: { text } } = await worker.recognize(imageFile);
      ocrResult = text;
      
      // Extract data from OCR text
      extractDataFromText(text);
      
    } catch (error) {
      console.error('OCR Error:', error);
      alert('Failed to process image. Please try again.');
    } finally {
      isProcessing = false;
    }
  }
  
  function extractDataFromText(text) {
    // Clean text
    const cleanText = text.replace(/\n+/g, ' ').trim();
    
    // Extract amount (look for numbers with Rp or IDR)
    const amountPatterns = [
      /Rp\.?\s*([\d.,]+)/i,
      /IDR\.?\s*([\d.,]+)/i,
      /TOTAL\.?\s*:?\s*([\d.,]+)/i,
      /JUMLAH\.?\s*:?\s*([\d.,]+)/i,
      /([\d.,]+)\s*Rp/i
    ];
    
    for (const pattern of amountPatterns) {
      const match = cleanText.match(pattern);
      if (match) {
        // Clean amount (remove dots/commas)
        let amount = match[1].replace(/\./g, '').replace(/,/g, '');
        extractedData.amount = amount;
        break;
      }
    }
    
    // Extract description (first meaningful line or merchant name)
    const lines = text.split('\n').filter(line => line.trim().length > 3);
    if (lines.length > 0) {
      // Try to find merchant name (usually first or second line)
      extractedData.desc = lines[0].trim();
    }
    
    // Try to guess category based on keywords
    const lowerText = cleanText.toLowerCase();
    if (lowerText.includes('food') || lowerText.includes('resto') || lowerText.includes('cafe') || lowerText.includes('makan')) {
      extractedData.category = 'Makanan';
    } else if (lowerText.includes('transport') || lowerText.includes('grab') || lowerText.includes('gojek')) {
      extractedData.category = 'Transport';
    } else if (lowerText.includes('shop') || lowerText.includes('toko') || lowerText.includes('mart')) {
      extractedData.category = 'Belanja';
    } else if (lowerText.includes('hospital') || lowerText.includes('klinik') || lowerText.includes('apotek')) {
      extractedData.category = 'Kesehatan';
    }
  }
  
  function useExtractedData() {
    dispatch('extracted', extractedData);
    onClose();
  }
  
  function clearImage() {
    imageFile = null;
    imagePreview = null;
    ocrResult = '';
    extractedData = { amount: '', desc: '', category: 'Lainnya' };
  }
</script>

<div class="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4" on:click={(e) => e.target === e.currentTarget && onClose()} on:keydown={(e) => e.key === 'Escape' && onClose()} role="dialog" aria-modal="true" tabindex="-1">
  <div class="bg-[#1e293b] border border-white/20 rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto" role="document">
    <div class="flex justify-between items-center mb-4">
      <h3 class="text-xl font-bold text-white">📸 Receipt Scanner (OCR)</h3>
      <button on:click={onClose} class="text-gray-400 hover:text-white transition" aria-label="Close">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>

    <div class="space-y-4">
      <!-- File Upload -->
      {#if !imagePreview}
        <div class="border-2 border-dashed border-white/20 rounded-xl p-8 text-center">
          <input 
            type="file" 
            accept="image/*" 
            capture="environment"
            on:change={handleFileSelect}
            class="hidden"
            id="receiptUpload"
          />
          <label for="receiptUpload" class="cursor-pointer">
            <div class="text-6xl mb-3">📷</div>
            <p class="text-white font-medium mb-1">Take Photo or Upload Receipt</p>
            <p class="text-sm text-gray-400">Click to take photo or select from gallery</p>
            <p class="text-xs text-gray-500 mt-2">Supported: JPG, PNG (max 5MB)</p>
          </label>
        </div>
      {:else}
        <!-- Image Preview -->
        <div class="relative">
          <img src={imagePreview} alt="Receipt" class="w-full h-64 object-contain bg-gray-800 rounded-xl" />
          <button 
            on:click={clearImage}
            class="absolute top-2 right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-2 transition"
            aria-label="Clear image"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd" />
            </svg>
          </button>
        </div>

        <!-- Process Button -->
        {#if !ocrResult}
          <button 
            on:click={processImage}
            disabled={isProcessing}
            class="w-full px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 disabled:opacity-50 text-white rounded-xl font-bold transition"
          >
            {isProcessing ? '🔄 Processing...' : '✨ Scan Receipt'}
          </button>
        {/if}

        <!-- OCR Results -->
        {#if ocrResult}
          <div class="space-y-4">
            <div class="bg-white/5 p-4 rounded-xl border border-white/10">
              <h4 class="text-sm font-bold text-white mb-2">Extracted Text:</h4>
              <p class="text-xs text-gray-300 font-mono whitespace-pre-wrap max-h-32 overflow-y-auto">{ocrResult}</p>
            </div>

            <div class="bg-green-500/10 border border-green-500/30 p-4 rounded-xl">
              <h4 class="text-sm font-bold text-green-400 mb-3">✅ Extracted Data:</h4>
              <div class="space-y-2">
                <div>
                  <label for="ocr-amount" class="text-xs text-gray-400">Amount</label>
                  <input 
                    id="ocr-amount"
                    bind:value={extractedData.amount}
                    type="number"
                    class="w-full p-2 border border-white/10 rounded-lg bg-white/5 text-white text-sm focus:ring-2 focus:ring-green-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label for="ocr-description" class="text-xs text-gray-400">Description</label>
                  <input 
                    id="ocr-description"
                    bind:value={extractedData.desc}
                    type="text"
                    class="w-full p-2 border border-white/10 rounded-lg bg-white/5 text-white text-sm focus:ring-2 focus:ring-green-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label for="ocr-category" class="text-xs text-gray-400">Category</label>
                  <select 
                    id="ocr-category"
                    bind:value={extractedData.category}
                    class="w-full p-2 border border-white/10 rounded-lg bg-white/5 text-white text-sm focus:ring-2 focus:ring-green-500 focus:outline-none"
                  >
                    <option value="Makanan">Makanan</option>
                    <option value="Transport">Transport</option>
                    <option value="Belanja">Belanja</option>
                    <option value="Hiburan">Hiburan</option>
                    <option value="Tagihan">Tagihan</option>
                    <option value="Kesehatan">Kesehatan</option>
                    <option value="Pendidikan">Pendidikan</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>
              </div>
            </div>

            <div class="flex gap-3">
              <button 
                on:click={clearImage}
                class="flex-1 px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl font-bold transition"
              >
                Scan Another
              </button>
              <button 
                on:click={useExtractedData}
                class="flex-1 px-4 py-3 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white rounded-xl font-bold transition"
              >
                Use This Data
              </button>
            </div>
          </div>
        {/if}
      {/if}
    </div>

    <div class="mt-6 p-4 bg-blue-500/10 border border-blue-500/30 rounded-xl">
      <p class="text-xs text-blue-300">
        <strong>💡 Tips:</strong> For best results:
        <br/>• Ensure good lighting
        <br/>• Keep receipt flat and clear
        <br/>• Avoid shadows or glare
        <br/>• Make sure text is readable
      </p>
    </div>
  </div>
</div>

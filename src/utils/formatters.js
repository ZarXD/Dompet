// Currency and number formatters
export function formatIDR(amount) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0
    }).format(amount);
}

// Date formatters
export function formatDate(dateString) {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('id-ID', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    }).format(date);
}

export function formatDateShort(dateString) {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('id-ID', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).format(date);
}

// Transaction type labels
export function getTypeLabel(type) {
    return type === 'income' ? 'Pemasukan' : 'Pengeluaran';
}

export function getTypeColor(type) {
    return type === 'income' ? 'text-green-400' : 'text-red-400';
}

// Frequency labels
export function getFrequencyLabel(freq) {
    return freq === 'daily' ? 'Harian' :
        freq === 'weekly' ? 'Mingguan' :
            'Bulanan';
}

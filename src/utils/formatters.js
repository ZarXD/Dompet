// Currency and number formatters
export function formatIDR(amount) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0
    }).format(amount);
}

// Date formatters (Indonesian format with WIB timezone)
export function formatDate(dateString) {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('id-ID', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        timeZone: 'Asia/Jakarta'
    }).format(date);
}

export function formatDateShort(dateString) {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        timeZone: 'Asia/Jakarta'
    }).format(date);
}

export function formatDateTime(dateString) {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Jakarta',
        timeZoneName: 'short'
    }).format(date).replace('GMT+7', 'WIB');
}

export function formatTime(dateString) {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        timeZone: 'Asia/Jakarta'
    }).format(date) + ' WIB';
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

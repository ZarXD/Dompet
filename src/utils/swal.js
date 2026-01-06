import Swal from 'sweetalert2';

// Liquid glass style configuration
const liquidGlassStyle = {
    background: 'rgba(30, 41, 59, 0.7)',
    backdropFilter: 'blur(20px)',
    borderRadius: '24px',
    border: '1px solid rgba(255, 255, 255, 0.2)',
    boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
    color: '#ffffff',
    padding: '2rem'
};

// Custom Swal with liquid glass theme
export const Toast = Swal.mixin({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true,
    background: 'rgba(30, 41, 59, 0.9)',
    backdropFilter: 'blur(20px)',
    color: '#ffffff',
    customClass: {
        popup: 'liquid-glass-toast',
        timerProgressBar: 'liquid-glass-progress'
    },
    didOpen: (toast) => {
        toast.addEventListener('mouseenter', Swal.stopTimer);
        toast.addEventListener('mouseleave', Swal.resumeTimer);
    }
});

// Success alert
export const showSuccess = (message, title = 'Berhasil!') => {
    return Swal.fire({
        icon: 'success',
        title,
        text: message,
        ...liquidGlassStyle,
        confirmButtonColor: '#10b981',
        confirmButtonText: 'OK',
        customClass: {
            popup: 'liquid-glass-popup',
            confirmButton: 'liquid-glass-button'
        }
    });
};

// Error alert
export const showError = (message, title = 'Error!') => {
    return Swal.fire({
        icon: 'error',
        title,
        text: message,
        ...liquidGlassStyle,
        confirmButtonColor: '#ef4444',
        confirmButtonText: 'OK',
        customClass: {
            popup: 'liquid-glass-popup',
            confirmButton: 'liquid-glass-button'
        }
    });
};

// Warning alert
export const showWarning = (message, title = 'Perhatian!') => {
    return Swal.fire({
        icon: 'warning',
        title,
        text: message,
        ...liquidGlassStyle,
        confirmButtonColor: '#f59e0b',
        confirmButtonText: 'OK',
        customClass: {
            popup: 'liquid-glass-popup',
            confirmButton: 'liquid-glass-button'
        }
    });
};

// Confirmation dialog
export const showConfirm = (message, title = 'Konfirmasi') => {
    return Swal.fire({
        icon: 'question',
        title,
        text: message,
        ...liquidGlassStyle,
        showCancelButton: true,
        confirmButtonColor: '#3b82f6',
        cancelButtonColor: '#6b7280',
        confirmButtonText: 'Ya',
        cancelButtonText: 'Batal',
        customClass: {
            popup: 'liquid-glass-popup',
            confirmButton: 'liquid-glass-button',
            cancelButton: 'liquid-glass-button'
        }
    });
};

// Info alert
export const showInfo = (message, title = 'Informasi') => {
    return Swal.fire({
        icon: 'info',
        title,
        text: message,
        ...liquidGlassStyle,
        confirmButtonColor: '#3b82f6',
        confirmButtonText: 'OK',
        customClass: {
            popup: 'liquid-glass-popup',
            confirmButton: 'liquid-glass-button'
        }
    });
};

// Toast notifications
export const toastSuccess = (message) => {
    return Toast.fire({
        icon: 'success',
        title: message
    });
};

export const toastError = (message) => {
    return Toast.fire({
        icon: 'error',
        title: message
    });
};

export const toastInfo = (message) => {
    return Toast.fire({
        icon: 'info',
        title: message
    });
};

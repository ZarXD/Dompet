// Budget calculations
export function calculateBudgetPercentage(budgetUsed, monthlyBudget) {
    return monthlyBudget > 0 ? (budgetUsed / monthlyBudget) * 100 : 0;
}

// Date calculations
export function daysDiff(date1, date2) {
    const d1 = new Date(date1);
    const d2 = new Date(date2);
    return Math.floor((d2 - d1) / (1000 * 60 * 60 * 24));
}

export function getDaysUntilDeadline(deadline) {
    if (!deadline) return null;
    const today = new Date();
    const target = new Date(deadline);
    const diff = Math.ceil((target - today) / (1000 * 60 * 60 * 24));
    return diff;
}

// Remove emoji icons from insights
export function generateInsights(trans, budget, used, income, expense) {
    const insights = [];

    // Budget alerts
    if (budget > 0) {
        const percentage = (used / budget) * 100;
        if (percentage > 100) {
            insights.push({
                type: 'warning',
                title: 'Budget Terlampaui!',
                message: `Pengeluaran melebihi budget ${Math.round(percentage - 100)}%`
            });
        } else if (percentage > 80) {
            insights.push({
                type: 'caution',
                title: 'Mendekati Limit Budget',
                message: `Sudah menggunakan ${Math.round(percentage)}% dari budget bulanan`
            });
        }
    }

    // Top spending category
    const expenseByCategory = {};
    trans.filter(t => t.type === 'expense').forEach(t => {
        const cat = t.category || 'Lainnya';
        expenseByCategory[cat] = (expenseByCategory[cat] || 0) + Number(t.amount);
    });

    if (Object.keys(expenseByCategory).length > 0) {
        const topCategory = Object.entries(expenseByCategory).sort((a, b) => b[1] - a[1])[0];
        const percentage = (topCategory[1] / expense) * 100;
        insights.push({
            type: 'info',
            title: 'Kategori Terbesar',
            message: `${topCategory[0]}: ${Math.round(percentage)}% dari total pengeluaran`
        });
    }

    // Savings rate
    if (income > 0) {
        const savingsRate = ((income - expense) / income) * 100;
        if (savingsRate >= 20) {
            insights.push({
                type: 'success',
                title: 'Hebat! Savings Rate Bagus',
                message: `Kamu saving ${Math.round(savingsRate)}% dari income`
            });
        } else if (savingsRate < 10 && savingsRate > 0) {
            insights.push({
                type: 'tip',
                title: 'Tips: Tingkatkan Savings',
                message: `Savings rate: ${Math.round(savingsRate)}%. Target minimal 20%`
            });
        }
    }

    // Income vs Expense balance
    if (expense > income) {
        insights.push({
            type: 'warning',
            title: 'Pengeluaran > Pemasukan',
            message: 'Waktunya evaluasi dan kurangi pengeluaran'
        });
    }

    return insights;
}

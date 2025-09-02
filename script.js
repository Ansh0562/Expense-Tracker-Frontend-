 // Transaction Manager Class
class TransactionManager {
    constructor() {
        this.transactions = this.loadTransactions();
        this.currentEditId = null;
        this.filteredTransactions = [...this.transactions];
        this.subCategories = {
            income: ['Salary', 'Allowances', 'Bonus', 'Petty Cash', 'Freelance', 'Investment Returns', 'Other Income'],
            expense: ['Rent', 'Food', 'Shopping', 'Entertainment', 'Transportation', 'Utilities', 'Healthcare', 'Education', 'Other Expense']
        };
        this.init();
    }

    init() {
        this.setDefaultDate();
        this.displayTransactions();
        this.updateSummary();
        this.updateChart();
        this.populateFilterSubCategories();
    }

    loadTransactions() {
        try {
            const stored = JSON.parse(localStorage.getItem('transactions') || '[]');
            return stored.map(t => ({
                ...t,
                id: t.id || this.generateId(),
                date: t.date,
                amount: parseFloat(t.amount)
            }));
        } catch (error) {
            console.error('Error loading transactions:', error);
            return [];
        }
    }

    saveTransactions() {
        try {
            localStorage.setItem('transactions', JSON.stringify(this.transactions));
        } catch (error) {
            console.error('Error saving transactions:', error);
            alert('Failed to save transaction. Please try again.');
        }
    }

    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    setDefaultDate() {
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('date').value = today;
    }

    addTransaction(transactionData) {
        const transaction = {
            id: this.generateId(),
            ...transactionData,
            amount: parseFloat(transactionData.amount)
        };
        
        this.transactions.unshift(transaction);
        this.saveTransactions();
        this.applyFilters();
        this.updateSummary();
        this.updateChart();
        this.populateFilterSubCategories();
    }

    updateTransaction(id, transactionData) {
        const index = this.transactions.findIndex(t => t.id === id);
        if (index !== -1) {
            this.transactions[index] = {
                id,
                ...transactionData,
                amount: parseFloat(transactionData.amount)
            };
            this.saveTransactions();
            this.applyFilters();
            this.updateSummary();
            this.updateChart();
            this.populateFilterSubCategories();
        }
    }

    deleteTransaction(id) {
        if (confirm('Are you sure you want to delete this transaction?')) {
            this.transactions = this.transactions.filter(t => t.id !== id);
            this.saveTransactions();
            this.applyFilters();
            this.updateSummary();
            this.updateChart();
            this.populateFilterSubCategories();
        }
    }

    getTransaction(id) {
        return this.transactions.find(t => t.id === id);
    }

    displayTransactions() {
        const tbody = document.getElementById('transactionsTableBody');
        
        if (this.filteredTransactions.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" class="no-data">
                        <div class="empty-state">
                            <div class="icon">📊</div>
                            <h3>No transactions found</h3>
                            <p>Add your first transaction to get started!</p>
                        </div>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = this.filteredTransactions.map(transaction => `
            <tr>
                <td>${this.formatDate(transaction.date)}</td>
                <td><span class="badge ${transaction.category}">${this.capitalize(transaction.category)}</span></td>
                <td>${transaction.subCategory}</td>
                <td>${transaction.description || '-'}</td>
                <td class="${transaction.category === 'income' ? 'amount-positive' : 'amount-negative'}">
                    ${transaction.category === 'income' ? '+' : '-'}₹${Math.abs(transaction.amount).toFixed(2)}
                </td>
                <td>
                    <button class="btn btn-warning" onclick="manager.editTransaction('${transaction.id}')">✏️ Edit</button>
                    <button class="btn btn-danger" onclick="manager.deleteTransaction('${transaction.id}')">🗑️ Delete</button>
                </td>
            </tr>
        `).join('');
    }

    updateSummary() {
        const income = this.transactions
            .filter(t => t.category === 'income')
            .reduce((sum, t) => sum + t.amount, 0);
        
        const expenses = this.transactions
            .filter(t => t.category === 'expense')
            .reduce((sum, t) => sum + t.amount, 0);
        
        const balance = income - expenses;

        document.getElementById('totalIncome').textContent = `₹${income.toFixed(2)}`;
        document.getElementById('totalExpenses').textContent = `₹${expenses.toFixed(2)}`;
        document.getElementById('netBalance').textContent = `₹${balance.toFixed(2)}`;
        
        // Update balance color based on positive/negative
        const balanceElement = document.getElementById('netBalance');
        balanceElement.style.color = balance >= 0 ? '#27ae60' : '#e74c3c';
    }

    applyFilters() {
        const categoryFilter = document.getElementById('filterCategory').value;
        const subCategoryFilter = document.getElementById('filterSubCategory').value;
        const dateFromFilter = document.getElementById('filterDateFrom').value;
        const dateToFilter = document.getElementById('filterDateTo').value;

        this.filteredTransactions = this.transactions.filter(transaction => {
            if (categoryFilter && transaction.category !== categoryFilter) return false;
            if (subCategoryFilter && transaction.subCategory !== subCategoryFilter) return false;
            if (dateFromFilter && transaction.date < dateFromFilter) return false;
            if (dateToFilter && transaction.date > dateToFilter) return false;
            return true;
        });

        this.displayTransactions();
    }

    sortTransactions(field, order = 'desc') {
        this.filteredTransactions.sort((a, b) => {
            let aVal = a[field];
            let bVal = b[field];
            
            if (field === 'date') {
                aVal = new Date(aVal);
                bVal = new Date(bVal);
            }
            
            if (order === 'desc') {
                return bVal > aVal ? 1 : -1;
            } else {
                return aVal > bVal ? 1 : -1;
            }
        });
        
        this.displayTransactions();
    }

    populateFilterSubCategories() {
        const subCategorySelect = document.getElementById('filterSubCategory');
        const allSubCategories = new Set();
        
        this.transactions.forEach(t => allSubCategories.add(t.subCategory));
        
        subCategorySelect.innerHTML = '<option value="">All Sub-Categories</option>';
        Array.from(allSubCategories).sort().forEach(subCat => {
            subCategorySelect.innerHTML += `<option value="${subCat}">${subCat}</option>`;
        });
    }

    updateSubCategories() {
        const categoryInputs = document.querySelectorAll('input[name="category"]');
        const selectedCategory = Array.from(categoryInputs).find(input => input.checked)?.value;
        const subCategorySelect = document.getElementById('subCategory');
        
        subCategorySelect.innerHTML = '<option value="">Select Sub-Category</option>';
        
        if (selectedCategory && this.subCategories[selectedCategory]) {
            this.subCategories[selectedCategory].forEach(subCat => {
                subCategorySelect.innerHTML += `<option value="${subCat}">${subCat}</option>`;
            });
        }
    }

    editTransaction(id) {
        const transaction = this.getTransaction(id);
        if (!transaction) return;
        
        this.currentEditId = id;
        
        // Populate form
        document.querySelector(`input[name="category"][value="${transaction.category}"]`).checked = true;
        this.updateSubCategories();
        document.getElementById('subCategory').value = transaction.subCategory;
        document.getElementById('amount').value = transaction.amount;
        document.getElementById('date').value = transaction.date;
        document.getElementById('description').value = transaction.description || '';
        
        // Update modal title
        document.getElementById('modalTitle').textContent = 'Edit Transaction';
        
        // Show modal
        document.getElementById('transactionModal').classList.add('show');
    }

    validateForm(formData) {
        const errors = {};
        
        // Category validation
        if (!formData.category) {
            errors.category = 'Please select a category';
        }
        
        // Sub-category validation
        if (!formData.subCategory) {
            errors.subCategory = 'Please select a sub-category';
        }
        
        // Amount validation
        if (!formData.amount || isNaN(formData.amount) || parseFloat(formData.amount) <= 0) {
            errors.amount = 'Please enter a valid amount greater than 0';
        }
        
        // Date validation
        if (!formData.date) {
            errors.date = 'Please select a date';
        } else {
            const selectedDate = new Date(formData.date);
            const today = new Date();
            today.setHours(23, 59, 59, 999);
            
            if (selectedDate > today) {
                errors.date = 'Date cannot be in the future';
            }
        }
        
        // Description validation
        if (formData.description && formData.description.length > 100) {
            errors.description = 'Description cannot exceed 100 characters';
        }
        
        return errors;
    }

    showErrors(errors) {
        // Clear all previous errors
        document.querySelectorAll('.error-message').forEach(elem => {
            elem.style.display = 'none';
        });
        document.querySelectorAll('.form-control').forEach(elem => {
            elem.classList.remove('error');
        });
        
        // Show new errors
        Object.keys(errors).forEach(field => {
            const errorElement = document.getElementById(field + 'Error');
            const inputElement = document.getElementById(field) || 
                               document.querySelector(`input[name="${field}"]`);
            
            if (errorElement) {
                errorElement.textContent = errors[field];
                errorElement.style.display = 'block';
            }
            
            if (inputElement) {
                inputElement.classList.add('error');
            }
        });
    }

    updateChart() {
        const canvas = document.getElementById('expenseChart');
        const ctx = canvas.getContext('2d');
        
        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Get expense data by sub-category
        const expenseData = {};
        this.transactions
            .filter(t => t.category === 'expense')
            .forEach(t => {
                expenseData[t.subCategory] = (expenseData[t.subCategory] || 0) + t.amount;
            });
        
        const entries = Object.entries(expenseData);
        
        if (entries.length === 0) {
            // Show no data message
            ctx.fillStyle = '#666';
            ctx.font = '20px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('No expense data to display', canvas.width/2, canvas.height/2);
            return;
        }
        
        // Calculate total and percentages
        const total = entries.reduce((sum, [, amount]) => sum + amount, 0);
        
        // Draw pie chart
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        const radius = Math.min(centerX, centerY) - 50;
        
        const colors = [
            '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', 
            '#9966FF', '#FF9F40', '#FF6384', '#C9CBCF'
        ];
        
        let currentAngle = 0;
        entries.forEach(([category, amount], index) => {
            const sliceAngle = (amount / total) * 2 * Math.PI;
            
            // Draw slice
            ctx.beginPath();
            ctx.arc(centerX, centerY, radius, currentAngle, currentAngle + sliceAngle);
            ctx.lineTo(centerX, centerY);
            ctx.fillStyle = colors[index % colors.length];
            ctx.fill();
            
            // Draw label
            const labelAngle = currentAngle + sliceAngle / 2;
            const labelX = centerX + Math.cos(labelAngle) * (radius + 30);
            const labelY = centerY + Math.sin(labelAngle) * (radius + 30);
            
            ctx.fillStyle = '#333';
            ctx.font = '12px Arial';
            ctx.textAlign = 'center';
            const percentage = ((amount / total) * 100).toFixed(1);
            ctx.fillText(`${category}`, labelX, labelY - 5);
            ctx.fillText(`₹${amount.toFixed(0)} (${percentage}%)`, labelX, labelY + 10);
            
            currentAngle += sliceAngle;
        });
    }

    exportToCSV() {
        if (this.transactions.length === 0) {
            alert('No transactions to export!');
            return;
        }
        
        const headers = ['Date', 'Category', 'Sub-Category', 'Description', 'Amount'];
        const csvData = [headers];
        
        this.transactions.forEach(t => {
            csvData.push([
                t.date,
                t.category,
                t.subCategory,
                t.description || '',
                t.category === 'income' ? t.amount : -t.amount
            ]);
        });
        
        const csvContent = csvData.map(row => 
            row.map(field => `"${String(field).replace(/"/g, '""')}"`).join(',')
        ).join('\n');
        
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `transactions_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }

    capitalize(str) {
        return str.charAt(0).toUpperCase() + str.slice(1);
    }
}

// Initialize the application
let manager;

document.addEventListener('DOMContentLoaded', function() {
    manager = new TransactionManager();
});

// Modal functions
function openAddTransactionModal() {
    document.getElementById('modalTitle').textContent = 'Add Transaction';
    document.getElementById('transactionForm').reset();
    manager.setDefaultDate();
    manager.currentEditId = null;
    
    // Clear errors
    document.querySelectorAll('.error-message').forEach(elem => {
        elem.style.display = 'none';
    });
    document.querySelectorAll('.form-control').forEach(elem => {
        elem.classList.remove('error');
    });
    
    document.getElementById('transactionModal').classList.add('show');
}

function closeModal() {
    document.getElementById('transactionModal').classList.remove('show');
}

function updateSubCategories() {
    manager.updateSubCategories();
}

function applyFilters() {
    manager.applyFilters();
}

function sortTransactions(field, order) {
    manager.sortTransactions(field, order);
}

function exportToCSV() {
    manager.exportToCSV();
}

// Form submission
document.addEventListener('DOMContentLoaded', function() {
    document.getElementById('transactionForm').addEventListener('submit', function(e) {
        e.preventDefault();
        
        try {
            const formData = new FormData(e.target);
            const transactionData = {
                category: formData.get('category'),
                subCategory: formData.get('subCategory'),
                amount: formData.get('amount'),
                date: formData.get('date'),
                description: formData.get('description').trim()
            };
            
            // Validate form
            const errors = manager.validateForm(transactionData);
            
            if (Object.keys(errors).length > 0) {
                manager.showErrors(errors);
                return;
            }
            
            // Save transaction
            if (manager.currentEditId) {
                manager.updateTransaction(manager.currentEditId, transactionData);
            } else {
                manager.addTransaction(transactionData);
            }
            
            // Close modal and reset form
            closeModal();
            e.target.reset();
            manager.setDefaultDate();
            
            // Show success message (optional)
            const action = manager.currentEditId ? 'updated' : 'added';
            setTimeout(() => {
                alert(`Transaction ${action} successfully!`);
            }, 100);
            
        } catch (error) {
            console.error('Error saving transaction:', error);
            alert('An error occurred while saving the transaction. Please try again.');
        }
    });
});

// Close modal when clicking outside
document.addEventListener('DOMContentLoaded', function() {
    document.getElementById('transactionModal').addEventListener('click', function(e) {
        if (e.target === this) {
            closeModal();
        }
    });
});

// Keyboard shortcuts
document.addEventListener('keydown', function(e) {
    // Escape to close modal
    if (e.key === 'Escape') {
        closeModal();
    }
    
    // Ctrl+N to add new transaction
    if (e.ctrlKey && e.key === 'n') {
        e.preventDefault();
        openAddTransactionModal();
    }
});

// Auto-save on form changes (for better UX)
document.addEventListener('DOMContentLoaded', function() {
    document.getElementById('transactionForm').addEventListener('input', function(event) {
        // Clear errors on input change
        const changedElement = event.target;
        if (changedElement.classList.contains('error')) {
            changedElement.classList.remove('error');
            const errorElement = document.getElementById(changedElement.name + 'Error');
            if (errorElement) {
                errorElement.style.display = 'none';
            }
        }
    });
});

// Initialize filter date inputs with current month range
document.addEventListener('DOMContentLoaded', function() {
    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
    const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    
    // Don't set default date range - let user choose
    // document.getElementById('filterDateFrom').value = firstDay.toISOString().split('T')[0];
    // document.getElementById('filterDateTo').value = lastDay.toISOString().split('T')[0];
});

// Service Worker for offline functionality (optional enhancement)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', function() {
        // Service worker registration would go here for offline support
        console.log('App loaded successfully');
    });
}

// Add some utility functions for better error handling
window.addEventListener('error', function(e) {
    console.error('Global error:', e.error);
    // In a production app, you might want to send this to a logging service
});

window.addEventListener('unhandledrejection', function(e) {
    console.error('Unhandled promise rejection:', e.reason);
    // In a production app, you might want to send this to a logging service
});

// Add loading state management
function showLoading() {
    document.body.style.cursor = 'wait';
}

function hideLoading() {
    document.body.style.cursor = 'default';
}

// Performance optimization: Debounced filter function
let filterTimeout;
function debouncedApplyFilters() {
    clearTimeout(filterTimeout);
    filterTimeout = setTimeout(() => {
        manager.applyFilters();
    }, 300);
}

// Replace immediate filter calls with debounced version for better performance
document.addEventListener('DOMContentLoaded', function() {
    document.getElementById('filterCategory').addEventListener('change', debouncedApplyFilters);
    document.getElementById('filterSubCategory').addEventListener('change', debouncedApplyFilters);
    document.getElementById('filterDateFrom').addEventListener('change', debouncedApplyFilters);
    document.getElementById('filterDateTo').addEventListener('change', debouncedApplyFilters);
});
// Constants
const API_BASE_URL = 'http://localhost:3000';
let currentPage = 1;
const limit = 10;
let searchQuery = '';

// DOM Elements
const tbody = document.getElementById('company-tbody');
const searchInput = document.getElementById('search-input');
const prevBtn = document.getElementById('prev-page');
const nextBtn = document.getElementById('next-page');
const totalResults = document.getElementById('total-results');
const pageRangeText = document.getElementById('page-range');
const loader = document.getElementById('loader');
const statTotal = document.getElementById('stat-total');
const statActive = document.getElementById('stat-active');
const statInactive = document.getElementById('stat-inactive');

// Initialization
document.addEventListener('DOMContentLoaded', () => {
    lucide.createIcons();
    fetchStats();
    fetchCompanies();
});

// Fetch Stats
async function fetchStats() {
    try {
        const response = await fetch(`${API_BASE_URL}/companies/summary`);
        const data = await response.json();
        statTotal.textContent = data.TOTAL || 0;
        statActive.textContent = data.ACTIVE || 0;
        statInactive.textContent = data.INACTIVE || 0;
    } catch (err) {
        console.error('Error fetching stats:', err);
    }
}

// Fetch Companies
async function fetchCompanies() {
    loader.style.display = 'flex';
    tbody.innerHTML = '';
    
    try {
        const params = new URLSearchParams({
            page: currentPage,
            limit: limit,
            search: searchQuery
        });

        const response = await fetch(`${API_BASE_URL}/companies?${params.toString()}`);
        const result = await response.json();
        
        renderTable(result.data);
        updatePagination(result.pagination);
    } catch (err) {
        console.error('Error fetching companies:', err);
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: var(--danger);">Error loading data. Is the backend running?</td></tr>';
    } finally {
        loader.style.display = 'none';
        lucide.createIcons();
    }
}

// Render Table
function renderTable(companies) {
    if (!companies || companies.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">No results found.</td></tr>';
        return;
    }

    companies.forEach(company => {
        const tr = document.createElement('tr');
        const statusClass = company.STATUS?.toUpperCase() === 'ACTIVE' ? 'badge-active' : 'badge-inactive';
        
        tr.innerHTML = `
            <td style="font-family: monospace; color: var(--primary-color);">${company.CIN}</td>
            <td style="font-weight: 500;">${company.COMPANY_NAME}</td>
            <td>${company.ROC || 'N/A'}</td>
            <td><span class="badge ${statusClass}">${company.STATUS || 'N/A'}</span></td>
            <td>${company.REGISTRATION_ID ? new Date(company.REGISTRATION_ID).toLocaleDateString() : 'N/A'}</td>
            <td style="text-align: right;">₹${(company.PAID_UP_CAPITAL || 0).toLocaleString()}</td>
        `;
        tbody.appendChild(tr);
    });
}

// Update Pagination
function updatePagination(pagination) {
    const { total, page, totalPages, limit } = pagination;
    totalResults.textContent = total;
    
    const start = (page - 1) * limit + 1;
    const end = Math.min(page * limit, total);
    pageRangeText.textContent = total > 0 ? `${start}-${end}` : '0-0';

    prevBtn.disabled = page <= 1;
    nextBtn.disabled = page >= totalPages;
}

// Event Listeners
let searchTimeout;
searchInput.addEventListener('input', (e) => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
        searchQuery = e.target.value.trim();
        currentPage = 1;
        fetchCompanies();
    }, 500);
});

prevBtn.addEventListener('click', () => {
    if (currentPage > 1) {
        currentPage--;
        fetchCompanies();
    }
});

nextBtn.addEventListener('click', () => {
    currentPage++;
    fetchCompanies();
});

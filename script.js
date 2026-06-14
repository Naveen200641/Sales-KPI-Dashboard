/**
 * Enterprise Sales KPI Dashboard - Application Script
 * Handles state, data simulation, UI bindings, Chart.js visualizations,
 * tabular data grids, theme switching, and custom sale recording.
 */

document.addEventListener('DOMContentLoaded', () => {
    // ==========================================
    // 1. STATE & GLOBAL CONFIGURATION
    // ==========================================
    const STATE = {
        transactions: [],      // All transactions (base currency: INR)
        filteredData: [],      // Transactions after applying current filters
        viewData: [],          // Transactions visible in the table after search
        filters: {
            timeframe: 'last-30',
            region: 'all',
            category: 'all'
        },
        currency: 'INR',
        exchangeRates: {
            INR: 1,
            USD: 0.012,       // 1 INR = 0.012 USD
            EUR: 0.011,       // 1 INR = 0.011 EUR
            GBP: 0.0094       // 1 INR = 0.0094 GBP
        },
        currencySymbols: {
            INR: '₹',
            USD: '$',
            EUR: '€',
            GBP: '£'
        },
        table: {
            searchQuery: '',
            sortBy: 'date',
            sortOrder: 'desc',
            currentPage: 1,
            pageSize: 8
        },
        theme: 'dark',
        fontSans: "'Plus Jakarta Sans', sans-serif"
    };

    // Chart References
    let salesChartInstance = null;
    let categoryChartInstance = null;
    let regionChartInstance = null;

    // Fixed Target Values based on Timeframe
    const TIMEFRAME_TARGETS = {
        'last-7': 120000,
        'last-30': 500000,
        'ytd': 2500000,
        'all': 5000000
    };

    // Standard local date references
    // Using user's current date: 2026-06-14
    const TODAY_DATE = new Date('2026-06-14');

    // ==========================================
    // 2. MOCK DATA GENERATOR
    // ==========================================
    function generateMockData() {
        const customers = [
            'Aarav Sharma', 'Aditi Rao', 'Rohan Verma', 'Priya Patel', 'Liam O\'Connor',
            'Emma Watson', 'Noah Miller', 'Sophia Chen', 'Jackson Davis', 'Olivia Taylor',
            'Lucas Martin', 'Mia Wilson', 'Ethan Hunt', 'Amara Diallo', 'Yuki Tanaka',
            'Carlos Ruiz', 'Fatima Al-Sayed', 'Devendra Singh', 'Kavita Mishra', 'Rajesh Gupta',
            'Sneha Reddy', 'Vikram Malhotra', 'Meera Nair', 'Arjun Joshi', 'Sarah Jenkins',
            'David Beckham', 'Elena Petrova', 'Hans Schmidt', 'Chloe Dubois', 'George Brown'
        ];

        const regions = ['North', 'South', 'East', 'West'];
        const categories = {
            'Electronics': { min: 8000, max: 45000, weight: 0.35 },
            'Apparel': { min: 1200, max: 8000, weight: 0.25 },
            'Home & Kitchen': { min: 2500, max: 18000, weight: 0.25 },
            'Books': { min: 300, max: 2000, weight: 0.15 }
        };

        const statuses = ['Completed', 'Pending', 'Refunded'];
        const list = [];
        let idCounter = 10001;

        // Generate data for the past 120 days from TODAY_DATE
        for (let i = 120; i >= 0; i--) {
            const currentDate = new Date(TODAY_DATE);
            currentDate.setDate(TODAY_DATE.getDate() - i);
            const dateString = currentDate.toISOString().split('T')[0];

            // Random number of sales on this day (0 to 3)
            const dailySalesCount = Math.floor(Math.random() * 4);

            for (let j = 0; j < dailySalesCount; j++) {
                // Select category based on weights
                const rand = Math.random();
                let category = 'Books';
                if (rand < 0.35) {
                    category = 'Electronics';
                } else if (rand < 0.60) {
                    category = 'Apparel';
                } else if (rand < 0.85) {
                    category = 'Home & Kitchen';
                }

                const catRange = categories[category];
                // Generate realistic amount
                const amount = Math.floor(Math.random() * (catRange.max - catRange.min + 1) + catRange.min);
                
                // Status distribution: 80% Completed, 15% Pending, 5% Refunded
                const statusRand = Math.random();
                let status = 'Completed';
                if (statusRand < 0.05) {
                    status = 'Refunded';
                } else if (statusRand < 0.20) {
                    status = 'Pending';
                }

                // Pick a customer and region
                const customer = customers[Math.floor(Math.random() * customers.length)];
                const region = regions[Math.floor(Math.random() * regions.length)];

                list.push({
                    id: `TX-${idCounter++}`,
                    date: dateString,
                    customer: customer,
                    region: region,
                    category: category,
                    amount: amount,
                    status: status
                });
            }
        }
        return list;
    }

    // Initialize state with data
    STATE.transactions = generateMockData();

    // ==========================================
    // 3. CORE UTILITY FUNCTIONS
    // ==========================================
    function parseDateString(str) {
        return new Date(str + 'T00:00:00');
    }

    function formatCurrency(amount) {
        const rate = STATE.exchangeRates[STATE.currency];
        const converted = amount * rate;
        const symbol = STATE.currencySymbols[STATE.currency];

        // Format according to local styles
        if (STATE.currency === 'INR') {
            return symbol + ' ' + Math.round(converted).toLocaleString('en-IN');
        } else {
            return symbol + ' ' + converted.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        }
    }

    // Check if a date falls within a specific timeframe relative to a benchmark date
    function isWithinTimeframe(dateStr, timeframe, benchmarkDate) {
        const date = parseDateString(dateStr);
        const diffTime = benchmarkDate - date;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (timeframe === 'last-7') {
            return diffDays >= 0 && diffDays <= 7;
        } else if (timeframe === 'last-30') {
            return diffDays >= 0 && diffDays <= 30;
        } else if (timeframe === 'ytd') {
            // YTD means current year
            return date.getFullYear() === benchmarkDate.getFullYear() && date <= benchmarkDate;
        } else if (timeframe === 'all') {
            return true;
        }
        return false;
    }

    // Check if a date falls in the PREVIOUS timeframe (for trend comparison)
    function isWithinPreviousTimeframe(dateStr, timeframe, benchmarkDate) {
        const date = parseDateString(dateStr);
        const diffTime = benchmarkDate - date;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (timeframe === 'last-7') {
            // Day 8 to Day 14 in past
            return diffDays > 7 && diffDays <= 14;
        } else if (timeframe === 'last-30') {
            // Day 31 to Day 60 in past
            return diffDays > 30 && diffDays <= 60;
        } else if (timeframe === 'ytd') {
            // Previous year
            return date.getFullYear() === (benchmarkDate.getFullYear() - 1);
        } else if (timeframe === 'all') {
            // All time has no previous timeframe
            return false;
        }
        return false;
    }

    // ==========================================
    // 4. DATA FILTERING & KPI LOGIC
    // ==========================================
    function filterData() {
        const { timeframe, region, category } = STATE.filters;

        // Current filtered subset
        STATE.filteredData = STATE.transactions.filter(item => {
            // 1. Timeframe
            const timeMatch = isWithinTimeframe(item.date, timeframe, TODAY_DATE);
            
            // 2. Region
            const regionMatch = (region === 'all' || item.region === region);
            
            // 3. Category
            const catMatch = (category === 'all' || item.category === category);

            return timeMatch && regionMatch && catMatch;
        });

        // Previous filtered subset (for comparison)
        const previousData = STATE.transactions.filter(item => {
            const timeMatch = isWithinPreviousTimeframe(item.date, timeframe, TODAY_DATE);
            const regionMatch = (region === 'all' || item.region === region);
            const catMatch = (category === 'all' || item.category === category);
            return timeMatch && regionMatch && catMatch;
        });

        calculateKPIs(STATE.filteredData, previousData);
        prepareTableView();
        renderCharts();
        generateInsights();
    }

    function calculateKPIs(currentSet, previousSet) {
        // --- 1. Total Revenue ---
        // Exclude refunded orders from revenue
        const revenueSum = set => set
            .filter(t => t.status !== 'Refunded')
            .reduce((sum, t) => sum + t.amount, 0);

        const currentRevenue = revenueSum(currentSet);
        const previousRevenue = revenueSum(previousSet);

        document.getElementById('kpi-revenue').textContent = formatCurrency(currentRevenue);
        
        // Target progress calculation
        const timeframe = STATE.filters.timeframe;
        const target = TIMEFRAME_TARGETS[timeframe] || 500000;
        const progressPct = Math.min((currentRevenue / target) * 100, 100);
        document.getElementById('revenue-progress').style.width = `${progressPct}%`;
        document.getElementById('revenue-progress-text').textContent = `Target: ${formatCurrency(target)} (${Math.round(progressPct)}% achieved)`;

        // Revenue Trend
        renderTrend('kpi-revenue-trend', currentRevenue, previousRevenue);


        // --- 2. Total Sales (Orders) ---
        // Count Completed + Pending
        const salesCount = set => set.filter(t => t.status !== 'Refunded').length;
        const currentSales = salesCount(currentSet);
        const previousSales = salesCount(previousSet);

        document.getElementById('kpi-sales').textContent = currentSales.toLocaleString();
        
        // Avg daily sales text
        let days = 30;
        if (timeframe === 'last-7') days = 7;
        else if (timeframe === 'ytd') {
            // Find start of year
            const startOfYear = new Date(TODAY_DATE.getFullYear(), 0, 1);
            days = Math.ceil((TODAY_DATE - startOfYear) / (1000 * 60 * 60 * 24));
        } else if (timeframe === 'all') {
            days = 120; // Simulated timeline span
        }
        const dailyAvg = (currentSales / days).toFixed(1);
        document.getElementById('kpi-sales-avg-daily').textContent = `Avg: ${dailyAvg} orders / day`;
        
        renderTrend('kpi-sales-trend', currentSales, previousSales);


        // --- 3. Average Order Value (AOV) ---
        const calcAov = (rev, sales) => sales > 0 ? rev / sales : 0;
        const currentAov = calcAov(currentRevenue, currentSales);
        const previousAov = calcAov(previousRevenue, previousSales);

        document.getElementById('kpi-aov').textContent = formatCurrency(currentAov);
        renderTrend('kpi-aov-trend', currentAov, previousAov);


        // --- 4. Conversion Rate ---
        // Simulate traffic based on orders + custom factor to make it realistic
        // (Conversion rates usually range from 1% to 6%)
        // Let's tie page visitors to timeframe days.
        const baseVisitorsPerDay = 450;
        const currentVisitors = days * baseVisitorsPerDay + (currentSales * 8);
        const previousVisitors = days * baseVisitorsPerDay + (previousSales * 8);

        const calcConv = (sales, visitors) => visitors > 0 ? (sales / visitors) * 100 : 0;
        const currentConv = calcConv(currentSales, currentVisitors);
        const previousConv = calcConv(previousSales, previousVisitors);

        document.getElementById('kpi-conversion').textContent = `${currentConv.toFixed(2)}%`;
        document.getElementById('conversion-visitors-sub').textContent = `Visitors: ${currentVisitors.toLocaleString()}`;
        renderTrend('kpi-conversion-trend', currentConv, previousConv);
    }

    function renderTrend(elementId, current, previous) {
        const el = document.getElementById(elementId);
        if (previous === 0) {
            el.className = 'kpi-trend trend-positive';
            el.innerHTML = `<i class="fa-solid fa-arrow-trend-up"></i> <span class="trend-val">New</span>`;
            return;
        }

        const pct = ((current - previous) / previous) * 100;
        const absPct = Math.abs(pct).toFixed(1);
        
        if (pct >= 0) {
            el.className = 'kpi-trend trend-positive';
            el.innerHTML = `<i class="fa-solid fa-arrow-trend-up"></i> <span class="trend-val">+${absPct}%</span>`;
        } else {
            el.className = 'kpi-trend trend-negative';
            el.innerHTML = `<i class="fa-solid fa-arrow-trend-down"></i> <span class="trend-val">-${absPct}%</span>`;
        }
    }

    // ==========================================
    // 5. DATA GRID & TRANSACTION TABLE CONTROL
    // ==========================================
    function prepareTableView() {
        const query = STATE.table.searchQuery.toLowerCase().trim();

        // Filter currently active filteredData subset by Search Query
        STATE.viewData = STATE.filteredData.filter(item => {
            if (!query) return true;
            return (
                item.customer.toLowerCase().includes(query) ||
                item.id.toLowerCase().includes(query) ||
                item.category.toLowerCase().includes(query) ||
                item.region.toLowerCase().includes(query) ||
                item.status.toLowerCase().includes(query) ||
                item.amount.toString().includes(query)
            );
        });

        // Apply Sorting
        const { sortBy, sortOrder } = STATE.table;
        STATE.viewData.sort((a, b) => {
            let valA = a[sortBy];
            let valB = b[sortBy];

            if (sortBy === 'amount') {
                valA = Number(valA);
                valB = Number(valB);
            } else if (sortBy === 'date') {
                valA = parseDateString(valA);
                valB = parseDateString(valB);
            } else {
                valA = valA.toString().toLowerCase();
                valB = valB.toString().toLowerCase();
            }

            if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
            if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
            return 0;
        });

        // Set Label
        document.getElementById('transaction-count-label').textContent = 
            `Showing ${STATE.viewData.length} of ${STATE.filteredData.length} transactions`;

        STATE.table.currentPage = 1; // Reset to page 1 on filter/search change
        renderTable();
    }

    function renderTable() {
        const tbody = document.getElementById('transactions-body');
        tbody.innerHTML = '';

        const { currentPage, pageSize } = STATE.table;
        const totalItems = STATE.viewData.length;
        const totalPages = Math.max(Math.ceil(totalItems / pageSize), 1);
        STATE.table.totalPages = totalPages;

        document.getElementById('current-page').textContent = currentPage;
        document.getElementById('total-pages').textContent = totalPages;

        // Enable/Disable pagination buttons
        document.getElementById('prev-page-btn').disabled = currentPage === 1;
        document.getElementById('next-page-btn').disabled = currentPage === totalPages;

        renderPaginationNumbers();

        if (totalItems === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align: center; padding: 40px; color: var(--text-muted);">
                        <i class="fa-solid fa-folder-open" style="font-size: 32px; margin-bottom: 12px; display: block;"></i>
                        No transactions found matching the criteria.
                    </td>
                </tr>
            `;
            return;
        }

        // Slice data for pagination
        const startIndex = (currentPage - 1) * pageSize;
        const endIndex = Math.min(startIndex + pageSize, totalItems);
        const paginatedSlice = STATE.viewData.slice(startIndex, endIndex);

        paginatedSlice.forEach(tx => {
            const tr = document.createElement('tr');
            
            // Format Status CSS class
            let statusClass = 'status-completed';
            if (tx.status === 'Pending') statusClass = 'status-pending';
            else if (tx.status === 'Refunded') statusClass = 'status-refunded';

            // Convert date to reader-friendly format
            const dateObj = parseDateString(tx.date);
            const formattedDate = dateObj.toLocaleDateString(undefined, { 
                month: 'short', 
                day: 'numeric', 
                year: 'numeric' 
            });

            tr.innerHTML = `
                <td style="font-weight: 500;">${formattedDate}</td>
                <td>
                    <div style="display: flex; flex-direction: column;">
                        <span style="font-weight: 600; color: var(--text-primary);">${tx.customer}</span>
                        <span style="font-size: 11px; color: var(--text-muted);">${tx.id}</span>
                    </div>
                </td>
                <td><span class="chart-pill" style="background-color: var(--bg-tertiary); font-weight:600;">${tx.region}</span></td>
                <td>${tx.category}</td>
                <td class="text-right" style="font-weight: 700; color: var(--text-primary);">${formatCurrency(tx.amount)}</td>
                <td><span class="status-badge ${statusClass}">${tx.status}</span></td>
            `;
            tbody.appendChild(tr);
        });
    }

    function renderPaginationNumbers() {
        const container = document.getElementById('pagination-numbers');
        container.innerHTML = '';

        const totalPages = STATE.table.totalPages;
        const currentPage = STATE.table.currentPage;

        // Show max 5 page numbers, centered around current page
        let startPage = Math.max(1, currentPage - 2);
        let endPage = Math.min(totalPages, startPage + 4);

        if (endPage - startPage < 4) {
            startPage = Math.max(1, endPage - 4);
        }

        for (let i = startPage; i <= endPage; i++) {
            const btn = document.createElement('button');
            btn.className = `pagination-number ${i === currentPage ? 'active' : ''}`;
            btn.textContent = i;
            btn.addEventListener('click', () => {
                STATE.table.currentPage = i;
                renderTable();
            });
            container.appendChild(btn);
        }
    }

    function handleTableHeaderSort(e) {
        const th = e.target.closest('th');
        if (!th || !th.classList.contains('sortable')) return;

        const sortField = th.dataset.sort;
        let order = 'asc';

        if (STATE.table.sortBy === sortField) {
            order = STATE.table.sortOrder === 'asc' ? 'desc' : 'asc';
        }

        STATE.table.sortBy = sortField;
        STATE.table.sortOrder = order;

        // Reset sort icons
        document.querySelectorAll('.transactions-table th i').forEach(icon => {
            icon.className = 'fa-solid fa-sort';
        });

        // Set active icon
        const activeIcon = th.querySelector('i');
        if (order === 'asc') {
            activeIcon.className = 'fa-solid fa-sort-up';
        } else {
            activeIcon.className = 'fa-solid fa-sort-down';
        }

        prepareTableView();
    }

    // Export Current View to CSV File
    function exportCSV() {
        if (STATE.viewData.length === 0) {
            alert("No data available to export.");
            return;
        }

        // Header
        let csvContent = "Transaction ID,Date,Customer Name,Region,Category,Amount (Base INR),Converted Amount,Currency,Status\n";
        
        const rate = STATE.exchangeRates[STATE.currency];
        const symbol = STATE.currencySymbols[STATE.currency];

        STATE.viewData.forEach(tx => {
            const convertedAmount = (tx.amount * rate).toFixed(2);
            // Replace commas in customer names to avoid CSV splitting errors
            const safeName = tx.customer.replace(/"/g, '""');
            csvContent += `"${tx.id}","${tx.date}","${safeName}","${tx.region}","${tx.category}",${tx.amount},${convertedAmount},"${STATE.currency}","${tx.status}"\n`;
        });

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", `sales_transactions_${STATE.filters.timeframe}_${STATE.filters.region}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    // ==========================================
    // 6. CHART.JS VISUALIZATIONS
    // ==========================================
    function getChartThemeColors() {
        const isDark = STATE.theme === 'dark';
        return {
            gridLines: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)',
            text: isDark ? '#9ca3af' : '#475569',
            accent: '#6366f1',
            accentGlow: 'rgba(99, 102, 241, 0.15)',
            colors: ['#6366f1', '#3b82f6', '#8b5cf6', '#ec4899', '#10b981', '#f59e0b']
        };
    }

    function renderCharts() {
        const themeColors = getChartThemeColors();
        
        // 1. PROCESS TREND DATA
        // Map date to accumulated sales sum
        const salesByDate = {};
        STATE.filteredData.forEach(item => {
            if (item.status !== 'Refunded') {
                salesByDate[item.date] = (salesByDate[item.date] || 0) + item.amount;
            }
        });

        // Sort dates chronologically
        const sortedDates = Object.keys(salesByDate).sort();
        const lineLabels = [];
        const lineValues = [];
        
        // Convert dates to nice UI labels
        sortedDates.forEach(dateStr => {
            const d = parseDateString(dateStr);
            lineLabels.push(d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }));
            // Convert currency values for chart
            lineValues.push(salesByDate[dateStr] * STATE.exchangeRates[STATE.currency]);
        });

        // Fallback for empty line chart
        const finalLabels = lineLabels.length > 0 ? lineLabels : ['No Data'];
        const finalValues = lineValues.length > 0 ? lineValues : [0];

        // RENDER LINE CHART
        const salesCtx = document.getElementById('salesChart').getContext('2d');
        
        // Gradient fill for area
        const salesGradient = salesCtx.createLinearGradient(0, 0, 0, 250);
        salesGradient.addColorStop(0, themeColors.accentGlow);
        salesGradient.addColorStop(1, 'rgba(99, 102, 241, 0)');

        if (salesChartInstance) {
            salesChartInstance.data.labels = finalLabels;
            salesChartInstance.data.datasets[0].data = finalValues;
            salesChartInstance.data.datasets[0].backgroundColor = salesGradient;
            salesChartInstance.options.scales.x.grid.color = themeColors.gridLines;
            salesChartInstance.options.scales.x.ticks.color = themeColors.text;
            salesChartInstance.options.scales.y.grid.color = themeColors.gridLines;
            salesChartInstance.options.scales.y.ticks.color = themeColors.text;
            salesChartInstance.update();
        } else {
            salesChartInstance = new Chart(salesCtx, {
                type: 'line',
                data: {
                    labels: finalLabels,
                    datasets: [{
                        label: `Revenue (${STATE.currency})`,
                        data: finalValues,
                        borderColor: themeColors.accent,
                        backgroundColor: salesGradient,
                        fill: true,
                        tension: 0.35,
                        borderWidth: 3,
                        pointRadius: finalLabels.length > 20 ? 1 : 4,
                        pointHoverRadius: 6,
                        pointBackgroundColor: themeColors.accent,
                        pointBorderColor: '#ffffff',
                        pointBorderWidth: 2
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            callbacks: {
                                label: function(context) {
                                    return `Revenue: ${formatChartValue(context.raw)}`;
                                }
                            }
                        }
                    },
                    scales: {
                        x: {
                            grid: { color: themeColors.gridLines },
                            ticks: { color: themeColors.text, font: { family: STATE.fontSans } }
                        },
                        y: {
                            grid: { color: themeColors.gridLines },
                            ticks: { 
                                color: themeColors.text,
                                callback: function(value) {
                                    return formatChartShortHand(value);
                                }
                            }
                        }
                    }
                }
            });
        }


        // 2. PROCESS CATEGORY DATA
        const categoriesData = { 'Electronics': 0, 'Apparel': 0, 'Home & Kitchen': 0, 'Books': 0 };
        STATE.filteredData.forEach(item => {
            if (item.status !== 'Refunded') {
                categoriesData[item.category] = (categoriesData[item.category] || 0) + item.amount;
            }
        });

        const catLabels = Object.keys(categoriesData);
        const catValues = catLabels.map(cat => categoriesData[cat] * STATE.exchangeRates[STATE.currency]);

        const catCtx = document.getElementById('categoryChart').getContext('2d');
        if (categoryChartInstance) {
            categoryChartInstance.data.labels = catLabels;
            categoryChartInstance.data.datasets[0].data = catValues;
            categoryChartInstance.update();
        } else {
            categoryChartInstance = new Chart(catCtx, {
                type: 'doughnut',
                data: {
                    labels: catLabels,
                    datasets: [{
                        data: catValues,
                        backgroundColor: ['#6366f1', '#3b82f6', '#8b5cf6', '#ec4899'],
                        borderWidth: STATE.theme === 'dark' ? 2 : 1,
                        borderColor: STATE.theme === 'dark' ? '#121824' : '#ffffff'
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: {
                                color: themeColors.text,
                                boxWidth: 12,
                                font: { size: 11 }
                            }
                        },
                        tooltip: {
                            callbacks: {
                                label: function(context) {
                                    return `Total: ${formatChartValue(context.raw)}`;
                                }
                            }
                        }
                    },
                    cutout: '65%'
                }
            });
        }


        // 3. PROCESS REGIONAL DATA
        const regionsData = { 'North': 0, 'South': 0, 'East': 0, 'West': 0 };
        STATE.filteredData.forEach(item => {
            if (item.status !== 'Refunded') {
                regionsData[item.region] = (regionsData[item.region] || 0) + item.amount;
            }
        });

        const regLabels = Object.keys(regionsData);
        const regValues = regLabels.map(reg => regionsData[reg] * STATE.exchangeRates[STATE.currency]);

        const regCtx = document.getElementById('regionChart').getContext('2d');
        if (regionChartInstance) {
            regionChartInstance.data.labels = regLabels;
            regionChartInstance.data.datasets[0].data = regValues;
            regionChartInstance.options.scales.x.grid.color = themeColors.gridLines;
            regionChartInstance.options.scales.x.ticks.color = themeColors.text;
            regionChartInstance.options.scales.y.grid.color = themeColors.gridLines;
            regionChartInstance.options.scales.y.ticks.color = themeColors.text;
            regionChartInstance.update();
        } else {
            regionChartInstance = new Chart(regCtx, {
                type: 'bar',
                data: {
                    labels: regLabels,
                    datasets: [{
                        data: regValues,
                        backgroundColor: 'rgba(59, 130, 246, 0.85)',
                        hoverBackgroundColor: '#3b82f6',
                        borderRadius: 6,
                        borderWidth: 0
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    indexAxis: 'y', // Makes it horizontal
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            callbacks: {
                                label: function(context) {
                                    return `Revenue: ${formatChartValue(context.raw)}`;
                                }
                            }
                        }
                    },
                    scales: {
                        x: {
                            grid: { color: themeColors.gridLines },
                            ticks: { 
                                color: themeColors.text,
                                callback: function(value) {
                                    return formatChartShortHand(value);
                                }
                            }
                        },
                        y: {
                            grid: { display: false },
                            ticks: { color: themeColors.text }
                        }
                    }
                }
            });
        }
    }

    function formatChartValue(val) {
        const symbol = STATE.currencySymbols[STATE.currency];
        return symbol + ' ' + Math.round(val).toLocaleString();
    }

    function formatChartShortHand(val) {
        const symbol = STATE.currencySymbols[STATE.currency];
        if (val >= 1000000) {
            return symbol + (val / 1000000).toFixed(1) + 'M';
        } else if (val >= 1000) {
            return symbol + (val / 1000).toFixed(0) + 'k';
        }
        return symbol + val;
    }

    // ==========================================
    // 7. SMART INSIGHTS GENERATION
    // ==========================================
    function generateInsights() {
        const container = document.getElementById('insights-content');
        if (STATE.filteredData.length === 0) {
            container.innerHTML = `<p class="insight-loading">No transactions in selected timeframe to derive insights.</p>`;
            return;
        }

        // 1. Calculate category share
        const catSum = {};
        let totalRev = 0;
        STATE.filteredData.forEach(tx => {
            if (tx.status !== 'Refunded') {
                catSum[tx.category] = (catSum[tx.category] || 0) + tx.amount;
                totalRev += tx.amount;
            }
        });

        let topCategory = 'None';
        let topCategoryAmt = 0;
        Object.keys(catSum).forEach(cat => {
            if (catSum[cat] > topCategoryAmt) {
                topCategoryAmt = catSum[cat];
                topCategory = cat;
            }
        });
        const topCategoryShare = totalRev > 0 ? ((topCategoryAmt / totalRev) * 100).toFixed(0) : 0;

        // 2. Calculate regional metrics
        const regionSum = {};
        STATE.filteredData.forEach(tx => {
            if (tx.status !== 'Refunded') {
                regionSum[tx.region] = (regionSum[tx.region] || 0) + tx.amount;
            }
        });

        let topRegion = 'None';
        let topRegionAmt = 0;
        Object.keys(regionSum).forEach(reg => {
            if (regionSum[reg] > topRegionAmt) {
                topRegionAmt = regionSum[reg];
                topRegion = reg;
            }
        });

        // 3. Refund rate
        const totalCount = STATE.filteredData.length;
        const refundCount = STATE.filteredData.filter(tx => tx.status === 'Refunded').length;
        const refundRate = totalCount > 0 ? ((refundCount / totalCount) * 100).toFixed(1) : 0;

        // Write HTML insights
        let html = `<ul class="insights-list">`;
        
        // Point 1: Top performer
        html += `<li><strong>Top Category:</strong> <span>${topCategory}</span> generated <strong>${formatCurrency(topCategoryAmt)}</strong>, capturing a massive <strong>${topCategoryShare}%</strong> of total sales revenue.</li>`;
        
        // Point 2: Region leader
        html += `<li><strong>Regional Spotlight:</strong> The <span>${topRegion} Region</span> dominates this block, producing <strong>${formatCurrency(regionSum[topRegion] || 0)}</strong> in sales volume.</li>`;
        
        // Point 3: Transaction status analysis
        if (refundRate > 8) {
            html += `<li><strong style="color: var(--danger);">High Returns Alert:</strong> The return rate is currently sitting at <strong>${refundRate}%</strong>. Consider investigating recent logistics/quality in the ${topCategory} category.</li>`;
        } else {
            html += `<li><strong>Healthy Return Rate:</strong> Refund rates are well-controlled at <strong>${refundRate}%</strong>, indicating high customer satisfaction and low shipping friction.</li>`;
        }

        // Point 4: Action Recommendation
        const timeframe = STATE.filters.timeframe;
        const target = TIMEFRAME_TARGETS[timeframe] || 500000;
        const achievedPct = totalRev / target;

        if (achievedPct < 0.5) {
            html += `<li><strong>Strategic Advisory:</strong> Revenue is at <strong>${Math.round(achievedPct * 100)}%</strong> of target. We recommend running a limited promotion on <em>${topCategory === 'Electronics' ? 'Apparel' : 'Electronics'}</em> to stimulate the low-velocity sectors.</li>`;
        } else if (achievedPct < 1.0) {
            html += `<li><strong>Strategic Advisory:</strong> You are approaching your target (<strong>${Math.round(achievedPct * 100)}%</strong>). A targeted campaign in the underperforming regions could close the remaining gap before the deadline.</li>`;
        } else {
            html += `<li><strong>Goal Unlocked:</strong> Target exceeded by <strong>+${Math.round((achievedPct - 1.0) * 100)}%</strong>! Consider raising the target for the next sprint cycle or diverting media budgets to maintain momentum.</li>`;
        }

        html += `</ul>`;
        container.innerHTML = html;
    }

    // ==========================================
    // 8. ADD TRANSACTION MODAL HANDLERS
    // ==========================================
    const modal = document.getElementById('add-sale-modal');
    const addSaleBtn = document.getElementById('add-sale-btn');
    const modalCloseX = document.getElementById('modal-close-x');
    const modalCancel = document.getElementById('modal-cancel-btn');
    const addSaleForm = document.getElementById('add-sale-form');

    function openModal() {
        modal.classList.add('active');
        // Set default date in modal to local today
        document.getElementById('modal-date').value = TODAY_DATE.toISOString().split('T')[0];
        // Set currency symbol prefix label
        document.getElementById('modal-currency-label').textContent = STATE.currencySymbols[STATE.currency];
        document.getElementById('modal-customer').focus();
    }

    function closeModal() {
        modal.classList.remove('active');
        addSaleForm.reset();
    }

    function handleFormSubmit(e) {
        e.preventDefault();

        const customer = document.getElementById('modal-customer').value.trim();
        const rawAmount = parseFloat(document.getElementById('modal-amount').value);
        const date = document.getElementById('modal-date').value;
        const region = document.getElementById('modal-region').value;
        const category = document.getElementById('modal-category').value;
        const status = document.getElementById('modal-status').value;

        if (!customer || isNaN(rawAmount) || !date || !region || !category || !status) {
            alert("Please fill in all required fields.");
            return;
        }

        // Convert amount back to base currency (INR) if input was done in another currency
        const rate = STATE.exchangeRates[STATE.currency];
        const baseAmount = Math.round(rawAmount / rate);

        // Create new item
        const txId = `TX-${Math.floor(10000 + Math.random() * 90000)}`;
        const newTx = {
            id: txId,
            date: date,
            customer: customer,
            region: region,
            category: category,
            amount: baseAmount,
            status: status
        };

        // Add to global state array
        STATE.transactions.unshift(newTx);

        // Visual feedback / Close
        closeModal();
        
        // Re-run filter and updates
        filterData();

        // Simple feedback
        setTimeout(() => {
            alert(`Successfully recorded transaction ${txId} for ${customer}!`);
        }, 300);
    }

    // ==========================================
    // 9. EVENT BINDINGS & INITIALIZATION
    // ==========================================
    
    // Core Filters
    document.getElementById('filter-date').addEventListener('change', (e) => {
        STATE.filters.timeframe = e.target.value;
        
        // Update trend period pill text
        const labelsMap = {
            'last-7': 'Last 7 Days',
            'last-30': 'Last 30 Days',
            'ytd': 'Year to Date',
            'all': 'All Time'
        };
        document.getElementById('trend-period-pill').textContent = labelsMap[e.target.value] || 'Custom';
        
        filterData();
    });

    document.getElementById('filter-region').addEventListener('change', (e) => {
        STATE.filters.region = e.target.value;
        filterData();
    });

    document.getElementById('filter-category').addEventListener('change', (e) => {
        STATE.filters.category = e.target.value;
        filterData();
    });

    document.getElementById('reset-filters').addEventListener('click', () => {
        document.getElementById('filter-date').value = 'last-30';
        document.getElementById('filter-region').value = 'all';
        document.getElementById('filter-category').value = 'all';

        STATE.filters.timeframe = 'last-30';
        STATE.filters.region = 'all';
        STATE.filters.category = 'all';
        
        document.getElementById('trend-period-pill').textContent = 'Last 30 Days';
        
        filterData();
    });

    // Currency Switcher
    document.getElementById('currency-select').addEventListener('change', (e) => {
        STATE.currency = e.target.value;
        
        // Update KPI icons dynamically
        const currencyIcon = document.getElementById('kpi-currency-icon');
        const iconClasses = {
            INR: 'fa-solid fa-indian-rupee-sign',
            USD: 'fa-solid fa-dollar-sign',
            EUR: 'fa-solid fa-euro-sign',
            GBP: 'fa-solid fa-sterling-sign'
        };
        currencyIcon.className = iconClasses[STATE.currency] || 'fa-solid fa-dollar-sign';

        // Re-run metric evaluations with converted values
        filterData();
    });

    // Table Actions
    document.getElementById('table-search').addEventListener('input', (e) => {
        const val = e.target.value;
        STATE.table.searchQuery = val;
        
        // Display clear button
        const clearBtn = document.getElementById('search-clear');
        if (val) {
            clearBtn.style.display = 'block';
        } else {
            clearBtn.style.display = 'none';
        }

        prepareTableView();
    });

    document.getElementById('search-clear').addEventListener('click', () => {
        const input = document.getElementById('table-search');
        input.value = '';
        STATE.table.searchQuery = '';
        document.getElementById('search-clear').style.display = 'none';
        prepareTableView();
    });

    // Table Sorting
    document.querySelector('.transactions-table thead').addEventListener('click', handleTableHeaderSort);

    // Pagination Click events
    document.getElementById('prev-page-btn').addEventListener('click', () => {
        if (STATE.table.currentPage > 1) {
            STATE.table.currentPage--;
            renderTable();
        }
    });

    document.getElementById('next-page-btn').addEventListener('click', () => {
        if (STATE.table.currentPage < STATE.table.totalPages) {
            STATE.table.currentPage++;
            renderTable();
        }
    });

    // CSV Export button
    document.getElementById('export-csv-btn').addEventListener('click', exportCSV);

    // Modal Triggers
    addSaleBtn.addEventListener('click', openModal);
    modalCloseX.addEventListener('click', closeModal);
    modalCancel.addEventListener('click', closeModal);
    addSaleForm.addEventListener('submit', handleFormSubmit);

    // Theme Switcher Logic
    const themeToggleBtn = document.getElementById('theme-toggle-btn');
    
    function applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        STATE.theme = theme;
        localStorage.setItem('sales-dashboard-theme', theme);
        
        // Update charts to match theme styling (gridlines, font color)
        if (salesChartInstance || categoryChartInstance || regionChartInstance) {
            renderCharts();
        }
    }

    themeToggleBtn.addEventListener('click', () => {
        const nextTheme = STATE.theme === 'dark' ? 'light' : 'dark';
        applyTheme(nextTheme);
    });

    // Load theme setting from local storage
    const savedTheme = localStorage.getItem('sales-dashboard-theme') || 'dark';
    applyTheme(savedTheme);

    // Set dynamic Date range in Subtitle (e.g. today's date)
    const formattedToday = TODAY_DATE.toLocaleDateString(undefined, {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });
    document.getElementById('current-date-subtitle').textContent = `Overview of business performance • As of ${formattedToday}`;

    // INITIAL DATA RUN
    filterData();
});

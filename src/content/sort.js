// Crypto Table Sorter - Browser Console Script
// Copy and paste this entire script into your browser's console (F12 -> Console tab)

(function() {
    'use strict';

    // Find the table using the specific ID and structure
    const container = document.getElementById('gracePeriodContent');
    if (!container) {
        console.error('Container #gracePeriodContent not found!');
        return;
    }

    const table = container.querySelector('.crypto-table-responsive table');
    if (!table) {
        console.error('Table not found inside #gracePeriodContent!');
        return;
    }

    const tbody = table.querySelector('tbody');
    const headerElements = Array.from(table.querySelectorAll('thead th')); // Convert to array

    if (!tbody || headerElements.length === 0) {
        console.error('Table body or headers not found!');
        return;
    }

    let currentSort = { column: -1, ascending: true };

    // Add styling for sortable headers
    const styleId = 'crypto-sorter-styles';
    if (!document.getElementById(styleId)) {
        const style = document.createElement('style');
        style.id = styleId;
        style.textContent = `
            #gracePeriodContent .sortable-header {
                cursor: pointer !important;
                user-select: none !important;
                position: relative !important;
                transition: background-color 0.2s !important;
            }
            #gracePeriodContent .sortable-header:hover {
                background-color: rgba(255, 255, 255, 0.05) !important;
            }
            #gracePeriodContent .sort-indicator {
                display: inline-block;
                margin-left: 5px;
                font-size: 12px;
                opacity: 0.5;
                transition: opacity 0.2s;
            }
            #gracePeriodContent .sort-indicator.active {
                opacity: 1;
                color: #4CAF50;
            }
        `;
        document.head.appendChild(style);
    }

    // Parsing functions for different data types
    const parsers = {
        // Parse coin symbol
        moneda: (cell) => {
            const symbol = cell.querySelector('.coin-symbol');
            return symbol ? symbol.textContent.trim().toUpperCase() : '';
        },

        // Parse date "09 Ago 2025 01:05"
        fecha: (cell) => {
            const text = cell.textContent.trim();
            const months = {
                'Ene': 0, 'Feb': 1, 'Mar': 2, 'Abr': 3, 'May': 4, 'Jun': 5,
                'Jul': 6, 'Ago': 7, 'Sep': 8, 'Oct': 9, 'Nov': 10, 'Dic': 11
            };
            const parts = text.split(' ');
            if (parts.length >= 4) {
                const day = parseInt(parts[0]);
                const month = months[parts[1]] || 0;
                const year = parseInt(parts[2]);
                const timeParts = parts[3].split(':');
                const hour = parseInt(timeParts[0]) || 0;
                const minute = parseInt(timeParts[1]) || 0;
                return new Date(year, month, day, hour, minute).getTime();
            }
            return 0;
        },

        // Parse price "$0.2148" or "$4,263.11"
        precio: (cell) => {
            const text = cell.textContent.trim();
            const cleaned = text.replace(/[$,]/g, '');
            return parseFloat(cleaned) || 0;
        },

        // Parse percentage "+2.30%" or "0%"
        porcentaje: (cell) => {
            const text = cell.textContent.trim();
            const cleaned = text.replace(/[+%]/g, '');
            return parseFloat(cleaned) || 0;
        },

        // Parse time remaining "(14.5h restantes)"
        tiempo: (cell) => {
            const text = cell.textContent.trim();
            const match = text.match(/\(([0-9.]+)h/);
            return match ? parseFloat(match[1]) : 0;
        }
    };

    // Determine parser for each column
    const columnParsers = [
        parsers.moneda,     // Moneda
        parsers.fecha,      // En Top Desde
        parsers.precio,     // Precio Inicial
        parsers.porcentaje, // Máx Subida %
        parsers.precio,     // Precio actual USD
        parsers.tiempo      // Tiempo
    ];

    // Sort function
    function sortTable(columnIndex) {
        console.log(`Starting sort for column ${columnIndex}...`);

        const rows = Array.from(tbody.querySelectorAll('tr.grace-period-row'));
        console.log(`Found ${rows.length} rows to sort`);

        if (rows.length === 0) {
            console.error('No rows found with class "grace-period-row"');
            return;
        }

        const parser = columnParsers[columnIndex];

        // Determine sort direction
        const ascending = (currentSort.column === columnIndex) ? !currentSort.ascending : true;

        // Sort rows
        rows.sort((a, b) => {
            const aCells = a.querySelectorAll('td');
            const bCells = b.querySelectorAll('td');

            if (!aCells[columnIndex] || !bCells[columnIndex]) {
                console.error('Cell not found at index', columnIndex);
                return 0;
            }

            const aValue = parser(aCells[columnIndex]);
            const bValue = parser(bCells[columnIndex]);

            if (aValue < bValue) return ascending ? -1 : 1;
            if (aValue > bValue) return ascending ? 1 : -1;
            return 0;
        });

        // Clear and re-append sorted rows
        rows.forEach(row => tbody.appendChild(row));

        // Update sort indicators
        updateSortIndicators(columnIndex, ascending);

        // Update current sort state
        currentSort = { column: columnIndex, ascending };

        const headerText = headerElements[columnIndex].textContent.replace(/[▲▼]/g, '').trim();
        console.log(`✅ Sorted by "${headerText}" - ${ascending ? 'Ascending ↑' : 'Descending ↓'}`);
    }

    // Update visual indicators
    function updateSortIndicators(columnIndex, ascending) {
        // Remove all existing indicators
        document.querySelectorAll('#gracePeriodContent .sort-indicator').forEach(el => el.remove());

        // Add indicators to all headers
        headerElements.forEach((header, index) => {
            const indicator = document.createElement('span');
            indicator.className = 'sort-indicator';

            if (index === columnIndex) {
                indicator.classList.add('active');
                indicator.textContent = ascending ? '▲' : '▼';
            } else {
                indicator.textContent = '▼';
            }

            header.appendChild(indicator);
        });
    }

    // Remove any existing click handlers and add new ones
    headerElements.forEach((header, index) => {
        // Clone to remove existing event listeners
        const newHeader = header.cloneNode(true);
        header.parentNode.replaceChild(newHeader, header);
        headerElements[index] = newHeader; // Update our array reference

        newHeader.classList.add('sortable-header');

        // Add click handler
        newHeader.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            sortTable(index);
        });
    });

    // Add initial indicators
    headerElements.forEach(header => {
        const indicator = document.createElement('span');
        indicator.className = 'sort-indicator';
        indicator.textContent = '▼';
        header.appendChild(indicator);
    });

    // Success message
    console.log('%c✅ Crypto Table Sorter Activated!', 'color: #4CAF50; font-weight: bold; font-size: 16px;');
    console.log('%c📊 Click any column header to sort. Click again to reverse order.', 'color: #2196F3; font-size: 14px;');
    console.log('\nAvailable columns to sort:');
    headerElements.forEach((h, i) => {
        const text = h.textContent.replace(/[▲▼]/g, '').trim();
        console.log(`  ${i + 1}. ${text}`);
    });
    console.log('\n💡 Tip: Sort by "Tiempo" to see coins expiring soon!');

    // Optional: Auto-sort by time remaining (ascending) to show expiring soon first
    // Uncomment the next line if you want to auto-sort
    // sortTable(5); // Sort by "Tiempo" column

})();
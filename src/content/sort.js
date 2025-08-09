// Crypto Table Sorter - Module for Chrome Extension
// Exports: enable, disable, isActive, canRun

const STYLE_ID = 'crypto-sorter-styles';
const CONTAINER_ID = 'gracePeriodContent';
const TABLE_SELECTOR = '.crypto-table-responsive table';

let state = {
  active: false,
  container: null,
  table: null,
  tbody: null,
  headers: [],
  currentSort: { column: -1, ascending: true },
};

function log(...args) {
  try { console.log(...args); } catch {}
}
function warn(...args) {
  try { console.warn(...args); } catch {}
}
function error(...args) {
  try { console.error(...args); } catch {}
}

export function canRun() {
  const container = document.getElementById(CONTAINER_ID);
  const table = container?.querySelector?.(TABLE_SELECTOR) || null;
  return Boolean(container && table && table.querySelector('tbody') && table.querySelectorAll('thead th').length);
}

function ensureStyle() {
  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement('style');
    style.id = STYLE_ID;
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

function updateSortIndicators(columnIndex, ascending) {
  const container = state.container || document.getElementById(CONTAINER_ID);
  container?.querySelectorAll?.('.sort-indicator')?.forEach(el => el.remove());

  state.headers.forEach((header, index) => {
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

function sortTable(columnIndex) {
  if (!state.tbody || !state.headers.length) return;

  log(`Starting sort for column ${columnIndex}...`);

  const rows = Array.from(state.tbody.querySelectorAll('tr.grace-period-row'));
  log(`Found ${rows.length} rows to sort`);

  if (rows.length === 0) {
    error('No rows found with class "grace-period-row"');
    return;
  }

  const parser = columnParsers[columnIndex];

  // Determine sort direction
  const ascending = (state.currentSort.column === columnIndex) ? !state.currentSort.ascending : true;

  // Sort rows
  rows.sort((a, b) => {
    const aCells = a.querySelectorAll('td');
    const bCells = b.querySelectorAll('td');

    if (!aCells[columnIndex] || !bCells[columnIndex]) {
      error('Cell not found at index', columnIndex);
      return 0;
    }

    const aValue = parser(aCells[columnIndex]);
    const bValue = parser(bCells[columnIndex]);

    if (aValue < bValue) return ascending ? -1 : 1;
    if (aValue > bValue) return ascending ? 1 : -1;
    return 0;
  });

  // Clear and re-append sorted rows
  rows.forEach(row => state.tbody.appendChild(row));

  // Update sort indicators
  updateSortIndicators(columnIndex, ascending);

  // Update current sort state
  state.currentSort = { column: columnIndex, ascending };

  const headerText = state.headers[columnIndex]?.textContent?.replace?.(/[▲▼]/g, '')?.trim?.() || '';
  log(`✅ Sorted by "${headerText}" - ${ascending ? 'Ascending ↑' : 'Descending ↓'}`);
}

export function enable() {
  if (state.active) return true;

  const container = document.getElementById(CONTAINER_ID);
  if (!container) {
    error('Container #gracePeriodContent not found!');
    return false;
  }

  const table = container.querySelector(TABLE_SELECTOR);
  if (!table) {
    error('Table not found inside #gracePeriodContent!');
    return false;
  }

  const tbody = table.querySelector('tbody');
  let headerElements = Array.from(table.querySelectorAll('thead th'));

  if (!tbody || headerElements.length === 0) {
    error('Table body or headers not found!');
    return false;
  }

  state = {
    active: true,
    container,
    table,
    tbody,
    headers: headerElements,
    currentSort: { column: -1, ascending: true },
  };

  ensureStyle();

  // Remove any existing click handlers and add new ones
  headerElements.forEach((header, index) => {
    const newHeader = header.cloneNode(true); // remove existing listeners
    newHeader.classList.add('sortable-header');
    newHeader.addEventListener('click', function(e) {
      e.preventDefault();
      e.stopPropagation();
      sortTable(index);
    });
    header.parentNode.replaceChild(newHeader, header);
  });

  // Refresh headers references after replacement
  state.headers = Array.from(state.table.querySelectorAll('thead th'));

  // Add initial indicators
  state.headers.forEach(header => {
    const indicator = document.createElement('span');
    indicator.className = 'sort-indicator';
    indicator.textContent = '▼';
    header.appendChild(indicator);
  });

  log('%c✅ Crypto Table Sorter Activated!', 'color: #4CAF50; font-weight: bold; font-size: 16px;');
  log('%c📊 Click any column header to sort. Click again to reverse order.', 'color: #2196F3; font-size: 14px;');
  log('\nAvailable columns to sort:');
  state.headers.forEach((h, i) => {
    const text = h.textContent.replace(/[▲▼]/g, '').trim();
    log(`  ${i + 1}. ${text}`);
  });
  log('\n💡 Tip: Sort by "Tiempo" to see coins expiring soon!');

  return true;
}

export function disable() {
  if (!state.active) return false;

  // Remove indicators
  state.container?.querySelectorAll?.('.sort-indicator')?.forEach(el => el.remove());

  // Remove event listeners by cloning headers again and removing the class
  if (state.table) {
    const headers = Array.from(state.table.querySelectorAll('thead th'));
    headers.forEach((header) => {
      const clone = header.cloneNode(true);
      clone.classList.remove('sortable-header');
      header.parentNode.replaceChild(clone, header);
    });
  }

  // Remove style tag we added (optional; will be re-injected on enable)
  const style = document.getElementById(STYLE_ID);
  if (style) style.remove();

  state = {
    active: false,
    container: null,
    table: null,
    tbody: null,
    headers: [],
    currentSort: { column: -1, ascending: true },
  };
  log('⚪ Crypto Table Sorter Deactivated');
  return true;
}

export function isActive() {
  return !!state.active;
}
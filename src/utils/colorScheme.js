/**
 * Division color mapping
 * Colors match the existing App.css division badge colors and extend to U16 and U19
 */
export const DIVISION_COLORS = {
  'U6': { bg: '#e8f5e9', text: '#2e7d32', border: '#4CAF50' },
  'U8': { bg: '#e3f2fd', text: '#1565c0', border: '#2196F3' },
  'U10': { bg: '#fff3e0', text: '#e65100', border: '#FF9800' },
  'U12': { bg: '#f3e5f5', text: '#7b1fa2', border: '#9C27B0' },
  'U14': { bg: '#ffebee', text: '#c62828', border: '#F44336' },
  'U16': { bg: '#e0f7fa', text: '#00695c', border: '#00BCD4' },
  'U19': { bg: '#fce4ec', text: '#880e4f', border: '#E91E63' }
};

// Default color for unknown divisions
const DEFAULT_COLOR = { bg: '#f5f5f5', text: '#616161', border: '#9E9E9E' };

/**
 * Extract division color for a given division string
 * @param {string} division - Division string (e.g., "U10 Boys", "U12")
 * @returns {Object} Color object with bg, text, and border properties
 */
export function getDivisionColor(division) {
  if (!division) return DEFAULT_COLOR;

  // Extract division prefix (U6, U8, U10, etc.)
  const match = division.match(/U\d+/i);
  if (!match) return DEFAULT_COLOR;

  const divisionKey = match[0].toUpperCase();
  return DIVISION_COLORS[divisionKey] || DEFAULT_COLOR;
}

/**
 * Get inline style object for an event card
 * @param {string} division - Division string
 * @returns {Object} Inline style object for event card
 */
export function getEventCardStyle(division) {
  const color = getDivisionColor(division);
  return {
    backgroundColor: color.bg,
    borderLeftColor: color.border,
    color: color.text
  };
}

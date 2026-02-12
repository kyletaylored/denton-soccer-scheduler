import { createTheme } from '@mantine/core';

export const theme = createTheme({
  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, sans-serif',
  primaryColor: 'blue',

  colors: {
    // Division colors matching existing palette from colors.css
    division: [
      '#e8f5e9', // U6 lightest (from division-u6 background)
      '#a5d6a7', // U6 light
      '#66bb6a', // U6 medium
      '#4CAF50', // U6 base (from --color-u6)
      '#43a047', // U6 dark
      '#388e3c', // U6 darker
      '#2e7d32', // U6 darkest (from division-u6 color)
      '#1b5e20',
      '#0d4f17',
      '#004d0f'
    ],
    // Additional division color scales for other divisions
    u8: [
      '#e3f2fd', // U8 lightest (from division-u8 background)
      '#90caf9',
      '#64b5f6',
      '#2196F3', // U8 base (from --color-u8)
      '#1e88e5',
      '#1976d2',
      '#1565c0', // U8 darkest (from division-u8 color)
      '#0d47a1',
      '#084594',
      '#063e7e'
    ],
    u10: [
      '#fff3e0', // U10 lightest (from division-u10 background)
      '#ffcc80',
      '#ffb74d',
      '#FF9800', // U10 base (from --color-u10)
      '#fb8c00',
      '#f57c00',
      '#e65100', // U10 darkest (from division-u10 color)
      '#d84315',
      '#bf360c',
      '#a02c0a'
    ],
    u12: [
      '#f3e5f5', // U12 lightest (from division-u12 background)
      '#ce93d8',
      '#ba68c8',
      '#9C27B0', // U12 base (from --color-u12)
      '#8e24aa',
      '#7b1fa2', // U12 darkest (from division-u12 color)
      '#6a1b9a',
      '#4a148c',
      '#38006b',
      '#2a004f'
    ],
    u14: [
      '#ffebee', // U14 lightest (from division-u14 background)
      '#ef9a9a',
      '#e57373',
      '#F44336', // U14 base (from --color-u14)
      '#e53935',
      '#d32f2f',
      '#c62828', // U14 darkest (from division-u14 color)
      '#b71c1c',
      '#a31010',
      '#8e0000'
    ],
    u16: [
      '#e0f7fa', // U16 lightest
      '#80deea',
      '#4dd0e1',
      '#00BCD4', // U16 base (from --color-u16)
      '#00acc1',
      '#0097a7',
      '#00838f',
      '#006064',
      '#004d56',
      '#003f4a'
    ],
    u19: [
      '#fce4ec', // U19 lightest
      '#f48fb1',
      '#f06292',
      '#E91E63', // U19 base (from --color-u19)
      '#d81b60',
      '#c2185b',
      '#ad1457',
      '#880e4f',
      '#6d0b3f',
      '#560930'
    ]
  },

  breakpoints: {
    xs: '36em',  // 576px
    sm: '48em',  // 768px - our desktop breakpoint
    md: '62em',  // 992px
    lg: '75em',  // 1200px
    xl: '88em'   // 1408px
  },

  // Default to desktop layout
  defaultRadius: 'md',

  components: {
    Container: {
      defaultProps: {
        sizes: {
          xs: 540,
          sm: 720,
          md: 960,
          lg: 1140,
          xl: 1320,
        },
      },
    },
  },
});

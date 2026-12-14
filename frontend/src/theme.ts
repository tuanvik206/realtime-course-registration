import { createTheme } from '@mantine/core';

export const colors = {
  bg: '#F6F5F2',
  cardBorder: '#E3E0D9',
  divider: '#EFEDE7',
  tableHead: '#FAF9F6',
  text: '#17211F',
  textSecondary: '#3E4643',
  textMuted: '#6B6660',
  placeholder: '#9A948C',
  brand: '#0E5049',
  brandHover: '#0B403A',
  brandSoft: '#EFF3F2',
  gold: '#E8C468',
  success: { bg: '#E9F5EE', fg: '#1F7A4D', border: '#C9E6D6' },
  warning: { bg: '#FFF5E0', fg: '#9A6B08', border: '#EFD9A6' },
  danger: { bg: '#FDECEA', fg: '#B42318', border: '#F5C6C0' },
  alert: { bg: '#FFF8E8', border: '#EBD9A8', accent: '#C99A21' },
};

export const theme = createTheme({
  primaryColor: 'brand',
  primaryShade: 7,
  fontFamily: "'Be Vietnam Pro', system-ui, sans-serif",
  headings: {
    fontFamily: "'Be Vietnam Pro', system-ui, sans-serif",
    fontWeight: '400',
  },
  defaultRadius: 'md',
  colors: {
    brand: [
      '#EAF3F1',
      '#D2E6E1',
      '#A8CDC4',
      '#7AB3A6',
      '#4C9A88',
      '#2C7F6E',
      '#166A5A',
      '#0E5049',
      '#0B403A',
      '#082E2A',
    ],
    gold: [
      '#FEFBF2',
      '#FCF3DC',
      '#F8E6B4',
      '#F3D98C',
      '#EFCC70',
      '#EAC15C',
      '#E8C468',
      '#D9AE4E',
      '#B88F3D',
      '#8F702F',
    ],
  },
  components: {
    Card: {
      defaultProps: { withBorder: true, radius: 'md' },
      styles: { root: { borderColor: colors.cardBorder } },
    },
  },
});

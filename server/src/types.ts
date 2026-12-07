export type Kind = 'page' | 'form' | 'email';
export type PropValue = string | number | boolean;
export interface Block {
  id: string;
  type: string;
  props: Record<string, PropValue>;
}
export interface Theme {
  palette: string; // key from PALETTES
  font: 'grotesk' | 'serif' | 'mono';
  radius: number;
}
export interface Design {
  id: string;
  workspace: string;
  name: string;
  kind: Kind;
  theme: Theme;
  blocks: Block[];
  slug: string | null;
  createdAt: string;
  updatedAt: string;
}
export interface Submission {
  id: string;
  slug: string;
  data: Record<string, string>;
  createdAt: string;
}

export const BLOCK_TYPES = [
  'hero', 'heading', 'text', 'button', 'image', 'features', 'quote', 'divider', 'spacer',
  'input', 'textarea', 'checkbox', 'select', 'submit',
] as const;
export const FORM_BLOCKS = new Set(['input', 'textarea', 'checkbox', 'select', 'submit']);

export const PALETTES: Record<string, { bg: string; surface: string; ink: string; accent: string; accentInk: string; soft: string }> = {
  paper:    { bg: '#FBF7EE', surface: '#FFFFFF', ink: '#16130F', accent: '#2E5BFF', accentInk: '#FFFFFF', soft: '#FFD84D' },
  tomato:   { bg: '#FFF1EB', surface: '#FFFFFF', ink: '#1A1110', accent: '#FF5A36', accentInk: '#1A1110', soft: '#B9A7FF' },
  midnight: { bg: '#121212', surface: '#1E1E22', ink: '#F4F1EA', accent: '#D7FF3A', accentInk: '#121212', soft: '#FF7AB6' },
  mint:     { bg: '#EEFBF4', surface: '#FFFFFF', ink: '#0F1A15', accent: '#137A5A', accentInk: '#FFFFFF', soft: '#9FE6C3' },
};

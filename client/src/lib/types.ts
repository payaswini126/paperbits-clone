export type Kind = 'page' | 'form' | 'email';
export type PropValue = string | number | boolean;
export interface Block { id: string; type: BlockType; props: Record<string, PropValue> }
export interface Theme { palette: PaletteKey; font: 'grotesk' | 'serif' | 'mono'; radius: number }
export interface Design {
  id: string; name: string; kind: Kind; theme: Theme; blocks: Block[]; slug: string | null;
  createdAt: string; updatedAt: string; submissionCount?: number;
}
export interface Submission { id: string; slug: string; data: Record<string, string>; createdAt: string }
export interface Template { key: string; title: string; blurb: string; kind: Kind; design: Design }

export const PALETTES = {
  paper:    { label: 'Paper',    bg: '#FBF7EE', surface: '#FFFFFF', ink: '#16130F', accent: '#2E5BFF', accentInk: '#FFFFFF', soft: '#FFD84D' },
  tomato:   { label: 'Tomato',   bg: '#FFF1EB', surface: '#FFFFFF', ink: '#1A1110', accent: '#FF5A36', accentInk: '#1A1110', soft: '#B9A7FF' },
  midnight: { label: 'Midnight', bg: '#121212', surface: '#1E1E22', ink: '#F4F1EA', accent: '#D7FF3A', accentInk: '#121212', soft: '#FF7AB6' },
  mint:     { label: 'Mint',     bg: '#EEFBF4', surface: '#FFFFFF', ink: '#0F1A15', accent: '#137A5A', accentInk: '#FFFFFF', soft: '#9FE6C3' },
} as const;
export type PaletteKey = keyof typeof PALETTES;

export type BlockType = 'hero' | 'heading' | 'text' | 'button' | 'image' | 'features' | 'quote' | 'divider' | 'spacer'
  | 'input' | 'textarea' | 'checkbox' | 'select' | 'submit';

type Field = { key: string; label: string; kind: 'text' | 'long' | 'select' | 'toggle' | 'number'; options?: string[] };
export interface BlockDef { type: BlockType; label: string; icon: string; group: 'Layout' | 'Content' | 'Form'; color: string; defaults: Block['props']; fields: Field[] }

const align: Field = { key: 'align', label: 'Align', kind: 'select', options: ['left', 'center', 'right'] };
export const BLOCKS: BlockDef[] = [
  { type: 'hero', label: 'Hero', icon: '✦', group: 'Layout', color: '#B9A7FF', defaults: { eyebrow: 'New', title: 'A big bold headline', subtitle: 'One sentence that explains the page.', cta: 'Get started', href: '#' },
    fields: [{ key: 'eyebrow', label: 'Eyebrow', kind: 'text' }, { key: 'title', label: 'Title', kind: 'text' }, { key: 'subtitle', label: 'Subtitle', kind: 'long' }, { key: 'cta', label: 'Button label', kind: 'text' }, { key: 'href', label: 'Button link', kind: 'text' }] },
  { type: 'heading', label: 'Heading', icon: 'H', group: 'Content', color: '#FFD84D', defaults: { text: 'Section heading', level: 2, align: 'left' },
    fields: [{ key: 'text', label: 'Text', kind: 'text' }, { key: 'level', label: 'Size', kind: 'select', options: ['1', '2', '3'] }, align] },
  { type: 'text', label: 'Paragraph', icon: '¶', group: 'Content', color: '#9FE6C3', defaults: { text: 'Write something your readers will care about.', align: 'left' },
    fields: [{ key: 'text', label: 'Text', kind: 'long' }, align] },
  { type: 'button', label: 'Button', icon: '◉', group: 'Content', color: '#FF8A6B', defaults: { label: 'Click me', href: 'https://example.com', tone: 'accent' },
    fields: [{ key: 'label', label: 'Label', kind: 'text' }, { key: 'href', label: 'Link', kind: 'text' }, { key: 'tone', label: 'Style', kind: 'select', options: ['accent', 'soft'] }] },
  { type: 'image', label: 'Picture', icon: '▣', group: 'Content', color: '#8FB4FF', defaults: { emoji: '🌄', caption: 'A picture caption', tone: 'soft' },
    fields: [{ key: 'emoji', label: 'Emoji art', kind: 'text' }, { key: 'caption', label: 'Caption', kind: 'text' }, { key: 'tone', label: 'Backdrop', kind: 'select', options: ['soft', 'accent'] }] },
  { type: 'features', label: 'Features', icon: '☷', group: 'Layout', color: '#FF9AC8', defaults: { items: '⚡ | Fast | Loads in a blink.\n🎨 | Pretty | Looks great anywhere.\n🔒 | Safe | Your data stays yours.' },
    fields: [{ key: 'items', label: 'One per line: icon | title | text', kind: 'long' }] },
  { type: 'quote', label: 'Quote', icon: '❝', group: 'Content', color: '#D7FF3A', defaults: { text: 'This changed how our team works.', author: 'A happy customer' },
    fields: [{ key: 'text', label: 'Quote', kind: 'long' }, { key: 'author', label: 'Author', kind: 'text' }] },
  { type: 'divider', label: 'Divider', icon: '—', group: 'Layout', color: '#E4DED0', defaults: {}, fields: [] },
  { type: 'spacer', label: 'Spacer', icon: '↕', group: 'Layout', color: '#E4DED0', defaults: { size: 32 }, fields: [{ key: 'size', label: 'Height (px)', kind: 'number' }] },
  { type: 'input', label: 'Text field', icon: '▭', group: 'Form', color: '#8FB4FF', defaults: { label: 'Your name', name: 'name', placeholder: 'Jane Doe', inputType: 'text', required: false },
    fields: [{ key: 'label', label: 'Label', kind: 'text' }, { key: 'name', label: 'Field key', kind: 'text' }, { key: 'placeholder', label: 'Placeholder', kind: 'text' }, { key: 'inputType', label: 'Type', kind: 'select', options: ['text', 'email', 'tel', 'number'] }, { key: 'required', label: 'Required', kind: 'toggle' }] },
  { type: 'textarea', label: 'Long answer', icon: '☰', group: 'Form', color: '#9FE6C3', defaults: { label: 'Message', name: 'message', placeholder: 'Tell us more…', required: false },
    fields: [{ key: 'label', label: 'Label', kind: 'text' }, { key: 'name', label: 'Field key', kind: 'text' }, { key: 'placeholder', label: 'Placeholder', kind: 'text' }, { key: 'required', label: 'Required', kind: 'toggle' }] },
  { type: 'checkbox', label: 'Checkbox', icon: '☑', group: 'Form', color: '#FFD84D', defaults: { label: 'Keep me posted', name: 'optin' },
    fields: [{ key: 'label', label: 'Label', kind: 'text' }, { key: 'name', label: 'Field key', kind: 'text' }] },
  { type: 'select', label: 'Dropdown', icon: '▾', group: 'Form', color: '#B9A7FF', defaults: { label: 'Pick one', name: 'choice', options: 'Option A, Option B, Option C', required: false },
    fields: [{ key: 'label', label: 'Label', kind: 'text' }, { key: 'name', label: 'Field key', kind: 'text' }, { key: 'options', label: 'Options (comma separated)', kind: 'text' }, { key: 'required', label: 'Required', kind: 'toggle' }] },
  { type: 'submit', label: 'Submit', icon: '➜', group: 'Form', color: '#FF8A6B', defaults: { label: 'Send' }, fields: [{ key: 'label', label: 'Label', kind: 'text' }] },
];
export const BLOCK_BY_TYPE = Object.fromEntries(BLOCKS.map((b) => [b.type, b])) as Record<BlockType, BlockDef>;
export const FORM_TYPES = new Set<BlockType>(['input', 'textarea', 'checkbox', 'select', 'submit']);

export function parseFeatures(items: unknown) {
  return String(items ?? '').split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((p) => p.length >= 2 && p[1]).map(([icon, title, body]) => ({ icon, title, body: body ?? '' }));
}
export const uid = (p = 'b') => `${p}-${Math.random().toString(36).slice(2, 10)}`;

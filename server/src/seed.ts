import type { Block, Design, Kind, Theme } from './types.js';

let n = 0;
const b = (type: string, props: Block['props'] = {}): Block => ({ id: `b${(++n).toString(36)}${Math.random().toString(36).slice(2, 6)}`, type, props });

type Tpl = {
  key: string;
  title: string;
  blurb: string;
  kind: Kind;
  slugBase: string;
  design: Omit<Design, 'id' | 'workspace' | 'slug' | 'createdAt' | 'updatedAt'>;
  sampleSubmissions?: Record<string, string>[];
};

const theme = (palette: string, font: Theme['font'] = 'grotesk', radius = 18): Theme => ({ palette, font, radius });

export function seedDesigns(): Tpl[] {
  return [
    {
      key: 'cafe-launch', title: 'Cafe launch page', blurb: 'A one-page site for a neighbourhood coffee bar opening.',
      kind: 'page', slugBase: 'juniper-coffee',
      design: {
        name: 'Juniper Coffee: opening week', kind: 'page', theme: theme('tomato', 'serif', 24),
        blocks: [
          b('hero', { eyebrow: 'Opening Saturday · 14 Linden St', title: 'Slow coffee for fast mornings', subtitle: 'Single-origin pour-overs, cardamom buns and a window seat with your name on it.', cta: 'See the menu', href: '#menu' }),
          b('features', { items: '☕ | Pour-over bar | Six rotating beans from small farms, brewed to order.\n🥐 | Baked at 6 am | Cardamom buns, olive-oil cake and a vegan cookie that sells out.\n💻 | Work-friendly | Quiet tables, fast wifi and plugs under every seat.' }),
          b('heading', { text: 'This week only', level: 2, align: 'left' }),
          b('text', { text: 'Bring a friend during opening week and the second drink is on us. No app, no points card, just say hi at the counter.', align: 'left' }),
          b('image', { emoji: '🫖', caption: 'The pour-over bar, 7 am', tone: 'soft' }),
          b('quote', { text: 'The cardamom bun alone is worth the walk across town.', author: 'Priya, first customer at the soft launch' }),
          b('button', { label: 'Get directions', href: 'https://maps.google.com', tone: 'accent' }),
        ],
      },
    },
    {
      key: 'workshop-rsvp', title: 'Workshop RSVP form', blurb: 'Collect sign-ups with name, email, ticket type and notes.',
      kind: 'form', slugBase: 'design-workshop-rsvp',
      design: {
        name: 'Design systems workshop RSVP', kind: 'form', theme: theme('paper', 'grotesk', 18),
        blocks: [
          b('heading', { text: 'Save your seat', level: 1, align: 'left' }),
          b('text', { text: 'A hands-on Saturday workshop on building a design system from scratch. 24 seats, lunch included.', align: 'left' }),
          b('input', { label: 'Full name', name: 'name', placeholder: 'Ada Lovelace', inputType: 'text', required: true }),
          b('input', { label: 'Work email', name: 'email', placeholder: 'ada@company.com', inputType: 'email', required: true }),
          b('select', { label: 'Ticket', name: 'ticket', options: 'Early bird ($49), Regular ($79), Student (free)', required: true }),
          b('textarea', { label: 'What do you hope to learn?', name: 'goals', placeholder: 'Tokens, components, docs...', required: false }),
          b('checkbox', { label: 'Email me the slides afterwards', name: 'slides' }),
          b('submit', { label: 'Reserve my seat' }),
        ],
      },
      sampleSubmissions: [
        { name: 'Marcus Lee', email: 'marcus@northwind.io', ticket: 'Early bird ($49)', goals: 'Naming tokens without arguing for a week', slides: 'yes' },
        { name: 'Sofia Ramos', email: 'sofia@studio-ramos.com', ticket: 'Regular ($79)', goals: 'Documenting components for devs', slides: 'no' },
        { name: 'Jin Park', email: 'jin.park@uni.edu', ticket: 'Student (free)', goals: 'Figma to code handoff', slides: 'yes' },
      ],
    },
    {
      key: 'product-update', title: 'Product update email', blurb: 'A newsletter that renders in email clients (table HTML export).',
      kind: 'email', slugBase: 'product-update',
      design: {
        name: 'Changelog email: November', kind: 'email', theme: theme('midnight', 'grotesk', 14),
        blocks: [
          b('heading', { text: 'What shipped in November', level: 1, align: 'center' }),
          b('text', { text: 'Three things you asked for, and one you did not know you needed.', align: 'center' }),
          b('image', { emoji: '🚀', caption: 'Dark mode, finally', tone: 'accent' }),
          b('features', { items: '🌙 | Dark mode | Every screen, every chart, synced to your OS.\n⚡ | 2x faster search | Results start showing as you type.\n🔗 | Share links | Send a read-only view to anyone, no login.' }),
          b('divider', {}),
          b('button', { label: 'Read the full changelog', href: 'https://example.com/changelog', tone: 'accent' }),
          b('text', { text: 'You are getting this because you signed up for product news. Reply to this email to tell us what to build next.', align: 'center' }),
        ],
      },
    },
  ];
}

export function blankDesign(kind: Kind): Tpl['design'] {
  const blocks: Block[] =
    kind === 'form'
      ? [b('heading', { text: 'Untitled form', level: 1, align: 'left' }), b('input', { label: 'Email', name: 'email', placeholder: 'you@example.com', inputType: 'email', required: true }), b('submit', { label: 'Send' })]
      : kind === 'email'
        ? [b('heading', { text: 'Hello there 👋', level: 1, align: 'center' }), b('text', { text: 'Write your message here.', align: 'center' }), b('button', { label: 'Call to action', href: 'https://example.com', tone: 'accent' })]
        : [b('hero', { eyebrow: 'New page', title: 'Your big headline', subtitle: 'Say what this page is about in one sentence.', cta: 'Get started', href: '#' })];
  return { name: `Untitled ${kind}`, kind, theme: theme(kind === 'email' ? 'paper' : 'mint'), blocks };
}

export function templates() {
  return seedDesigns().map(({ key, title, blurb, kind, design }) => ({ key, title, blurb, kind, design }));
}

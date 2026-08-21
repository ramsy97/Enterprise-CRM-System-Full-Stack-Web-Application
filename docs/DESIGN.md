---
name: Kinetic Enterprise
colors:
  surface: '#f8f9ff'
  surface-dim: '#cbdbf5'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e5eeff'
  surface-container-high: '#dce9ff'
  surface-container-highest: '#d3e4fe'
  on-surface: '#0b1c30'
  on-surface-variant: '#464555'
  inverse-surface: '#213145'
  inverse-on-surface: '#eaf1ff'
  outline: '#777587'
  outline-variant: '#c7c4d8'
  surface-tint: '#4d44e3'
  primary: '#3525cd'
  on-primary: '#ffffff'
  primary-container: '#4f46e5'
  on-primary-container: '#dad7ff'
  inverse-primary: '#c3c0ff'
  secondary: '#6b38d4'
  on-secondary: '#ffffff'
  secondary-container: '#8455ef'
  on-secondary-container: '#fffbff'
  tertiary: '#7e3000'
  on-tertiary: '#ffffff'
  tertiary-container: '#a44100'
  on-tertiary-container: '#ffd2be'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#e2dfff'
  primary-fixed-dim: '#c3c0ff'
  on-primary-fixed: '#0f0069'
  on-primary-fixed-variant: '#3323cc'
  secondary-fixed: '#e9ddff'
  secondary-fixed-dim: '#d0bcff'
  on-secondary-fixed: '#23005c'
  on-secondary-fixed-variant: '#5516be'
  tertiary-fixed: '#ffdbcc'
  tertiary-fixed-dim: '#ffb695'
  on-tertiary-fixed: '#351000'
  on-tertiary-fixed-variant: '#7b2f00'
  background: '#f8f9ff'
  on-background: '#0b1c30'
  surface-variant: '#d3e4fe'
typography:
  page-title:
    fontFamily: Inter
    fontSize: 30px
    fontWeight: '600'
    lineHeight: 38px
    letterSpacing: -0.02em
  section-header:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.01em
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.05em
  caption:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '400'
    lineHeight: 14px
  data-tabular:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '500'
    lineHeight: 18px
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  container-margin: 24px
  gutter: 16px
  sidebar-expanded: 240px
  sidebar-collapsed: 64px
  stack-compact: 4px
  stack-default: 12px
  stack-loose: 24px
---

## Brand & Style

The design system is engineered for high-trust, data-intensive B2B environments. It prioritizes clarity, efficiency, and professional rigor. The aesthetic is **Corporate / Modern**, drawing inspiration from precision-focused tools like Linear and Stripe. 

Key characteristics include:
- **High Information Density:** Maximizing screen real estate without sacrificing legibility.
- **Structured Precision:** A rigorous adherence to grid systems and consistent alignment.
- **Subtle Sophistication:** Utilizing micro-interactions, monochromatic surfaces, and purposeful color application to guide the user's attention toward critical data points.
- **Functional Clarity:** Removing unnecessary decorative elements to focus on utility and decision-making for Indonesian enterprise users.

## Colors

The palette is anchored by a professional Indigo, signifying stability and technical competence. 

- **Primary (#4F46E5):** Used for primary actions, active navigation states, and key interactive elements.
- **Marketing (#8B5CF6):** Reserved for upsell moments, new feature highlights, and analytics insights.
- **Semantic Palette:** Green, Amber, and Red are strictly reserved for status indicators (Won/Active, Pending/Warning, Lost/Error). 
- **Neutral Grays:** A cool-toned gray scale is used for borders (#E2E8F0), secondary text (#64748B), and subtle surface backgrounds (#F8FAFC) to create a layered, organized interface.

## Typography

This design system uses **Inter** exclusively to ensure a systematic and utilitarian feel across all modules.

- **Tabular Numerics:** For currency (IDR) and data tables, always enable `tnum` (tabular figures) to ensure columns of numbers align vertically for easier scanning.
- **Information Hierarchy:** Use `label-md` in all-caps for metadata headers or small section labels to provide contrast without increasing size.
- **Density:** `body-sm` (13px) is the standard for data-heavy views like data tables and sidebar items to maintain high information density.

## Layout & Spacing

The layout utilizes a **Fixed-Fluid Hybrid** model. The sidebar remains fixed (toggleable between expanded and collapsed), while the main content area occupies the remaining fluid width, constrained by a max-width of 1600px for ultra-wide displays.

- **Grid:** A 12-column grid is used for dashboard layouts. 
- **Density Settings:** Elements in data tables and sidebars follow a 4px baseline grid, whereas marketing and landing pages use an 8px baseline.
- **Indonesian Context:** Layouts must account for longer entity names (e.g., "PT Asuransi Jiwa Bersama Bumiputera 1912") by implementing smart truncation with tooltips or flexible text wrapping in table cells.

## Elevation & Depth

This design system uses **Tonal Layers** and **Low-Contrast Outlines** rather than heavy shadows to signify depth, maintaining a modern and flat "SaaS" aesthetic.

- **Surface Tiers:**
    - **Tier 0 (Background):** #F8FAFC (Light Gray) for the main application backdrop.
    - **Tier 1 (Cards/Sidebar):** #FFFFFF (White) with a 1px border of #E2E8F0.
    - **Tier 2 (Modals/Popovers):** #FFFFFF with a soft, diffused shadow (0 4px 6px -1px rgb(0 0 0 / 0.1)).
- **Focus States:** High-contrast 2px borders using the primary color are preferred over glows to maintain a crisp, professional look.

## Shapes

The shape language is **Soft (0.25rem)**. This subtle rounding maintains the professional "geometric" feel of an enterprise tool while softening the overall UI to feel modern and accessible.

- **Standard Elements:** Inputs, buttons, and small cards use 4px (0.25rem) radius.
- **Large Containers:** Modals and main dashboard cards use 8px (0.5rem) radius.
- **Status Badges:** Use 4px radius for a "tag" look; avoid fully pill-shaped badges to differentiate status indicators from action buttons.

## Components

### Sidebar & Topbar
- **Sidebar:** Dark neutral or white background with high-contrast active states. Supports nesting for hierarchical navigation (e.g., Accounts > Leads).
- **Global Search:** Centrally located in the Topbar, accessible via `CMD+K`. Use a "Ghost" style input.

### Data Display
- **Data Tables:** Dense (32px-40px row height). Headers are `label-md` with sorting icons. First column (usually Entity Name like "PT ABC") is semi-bold primary color to indicate it is clickable.
- **KPI Cards:** Display a single metric (e.g., Rp 2.5B), a trend sparkline, and a percentage change indicator.
- **Kanban Cards:** Minimalist cards for the pipeline view. Use vertical colored bars on the left edge to indicate priority rather than coloring the whole card.

### Interactive Elements
- **Buttons:** 
    - *Primary:* Solid Indigo.
    - *Secondary:* White background with Gray border.
    - *Tertiary/Ghost:* No border, used for utility actions in tables.
- **Status Badges:** Subtle background tints (10% opacity of the base color) with dark text for maximum legibility (e.g., Success Green text on light mint background).
- **Chronological Timelines:** A 2px vertical gray line with small 8px circular nodes representing activities (Calls, Emails, Meetings).
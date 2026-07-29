<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Royal Wing Website — Project Rules

This is NOT a clone. We are building a new premium website by combining ideas from multiple competitor websites.

## Design Strategy

- Content, branding, and color scheme should follow [Royal Wing](https://royalwing.org/).
- Layout inspiration may come from multiple competitor websites.
- The final result must look like a premium custom website — not a copy of any single competitor.

## Global Layout

Use ONE consistent container across the entire website.

```
width: 100%;
max-width: 1400px; /* use w-[1400px] max-w-full for responsive safety under 1400px */
margin-inline: auto;
```

- Every section MUST align to this same container.
- Never let one section start earlier or later than another.
- All sections must have perfectly aligned left and right edges.
- Do NOT use `max-w-7xl` or inconsistent widths (e.g. 1100px / 1440px).

Horizontal padding should stay consistent site-wide (prefer `px-10` / 40px desktop unless a section explicitly requires otherwise).

## Responsiveness

The website must scale properly on:

- Large Desktop
- Desktop
- Laptop
- Tablet
- Mobile

Rules:

- Maintain the same visual proportions across devices.
- No horizontal scrolling.
- No broken spacing.
- No inconsistent paddings.

## Global Spacing

Maintain consistent spacing throughout the project:

- Section top spacing: 30–60px
- Section bottom spacing: 30–60px
- Gap between heading and paragraph: 20–24px
- Gaps between components should remain consistent

## Component Structure

Every section must be its own reusable component.

Examples: `HeroSection`, `ServicesSection`, `AboutSection`, `TestimonialsSection`, `Footer`

- Never build the whole page inside `app/page.tsx`.
- `page.tsx` should ONLY import and render components.

## Design System

Maintain one consistent design language across the site:

- Border radius
- Shadows
- Button styles
- Typography
- Icon sizes
- Hover effects
- Card spacing
- Container spacing

Everything should feel like one professional design system.

## Animations

- Keep animations minimal.
- Add animations only when asked.
- Prefer subtle hover effects.
- Avoid unnecessary motion.
- Focus on clean premium UI.

## Code Quality

- Write clean production-level React + Next.js + Tailwind CSS.
- Reusable components.
- Clean folder structure.
- No duplicated code.
- No inline styles.

## Images & Icons

### Images

- Do NOT directly copy or download images from competitor websites.
- Use AI-generated images instead.
- Images may take inspiration from competitors, but must be newly generated and visually unique.
- Every image should match Royal Wing branding and color palette.
- Maintain one consistent visual style across the entire website.

Image style:

- Modern corporate
- Premium business
- Professional
- Clean lighting
- High quality
- Photorealistic
- Consistent color grading

Never mix different image styles.

### Videos

- If a section requires videos, use unique AI-generated videos or project assets only.
- Never copy videos from competitor websites.

### Icons

- Use Lucide React icons ONLY.
- Do not download icons from other websites.
- Keep one consistent icon style throughout the project.
- Icon sizes should remain consistent.
- Icon stroke width should remain consistent.
- Icon colors should follow the website color palette.

## Section Development

- Build the website section-by-section.
- Keep the same section order as the previous project.
- Only the design language changes — not the section order.
- Always complete one section before moving to the next.
- Never redesign previously approved sections unless specifically requested.

Every section should:

- Follow the same global container (1400px)
- Follow the same spacing system
- Follow the same typography system
- Follow the same design system
- Feel visually connected with previous sections
- Never look copied from one website

Each section should combine inspiration from multiple competitor websites while maintaining Royal Wing branding and content.

## Before Creating Any New Section

1. Ensure it follows the same global container, spacing, typography, and design system.
2. Every new section must visually connect with the previous one.
3. It must feel like part of the same website.
4. Do not redesign previously approved sections unless asked.

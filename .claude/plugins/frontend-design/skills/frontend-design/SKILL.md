---
name: frontend-design
description: Guide creation of distinctive, production-grade frontend interfaces. Use this skill when building UI components, web pages, or any frontend design work that needs to avoid generic aesthetics and achieve memorable, intentional design.
---

# Frontend Design Skill

## Purpose

This skill guides the creation of distinctive, production-grade frontend interfaces that avoid generic "AI slop" aesthetics. It ensures every design decision is intentional and cohesive.

## Design Framework

Before writing any code, establish these four elements:

### 1. Purpose
- What problem does this solve?
- Who uses it?
- What's the core user journey?

### 2. Tone
Choose a specific aesthetic direction:

| Tone | Characteristics |
|------|-----------------|
| **Brutalist** | Raw, honest, high-contrast, exposed structure |
| **Maximalist** | Bold colors, rich textures, dense information |
| **Retro-futuristic** | Neon accents, chrome gradients, pixel fonts |
| **Luxury/Refined** | Subtle animations, premium typography, muted palettes |
| **Playful/Toy-like** | Rounded corners, bright colors, bouncy animations |
| **Organic/Natural** | Earthy tones, flowing shapes, subtle gradients |
| **Minimalist** | Clean lines, ample whitespace, essential elements only |

### 3. Constraints
- Technical requirements (frameworks, browsers)
- Performance budgets
- Accessibility requirements (WCAG level)
- Responsive breakpoints

### 4. Differentiation
- What makes this memorable?
- The "unforgettable element" that sets it apart

## Design Guidelines

### Typography
- Choose distinctive fonts beyond defaults
- Intentional display/body font pairings
- Consider variable fonts for flexibility
- Establish clear hierarchy with size, weight, and spacing

### Color & Theme
- Build cohesive palettes using CSS custom properties
- Dominant color with sharp, intentional accents
- Consider dark/light mode from the start
- Use color to guide attention and indicate state

### Motion & Animation
- CSS animations and transitions with purpose
- Staggered reveals for lists and grids
- Scroll-triggered animations where appropriate
- Hover surprises that delight without distracting

### Spatial Composition
- Embrace asymmetry where it adds interest
- Use overlap and layering intentionally
- Unexpected layouts that still serve usability
- Masterful negative space control

### Visual Details
- Textures and patterns that match the aesthetic
- Gradients (subtle or bold) as a design tool
- Shadows with intention (depth or style)
- Border treatments that reinforce the tone

## Anti-Patterns to Avoid

- **Generic fonts**: Inter, Roboto, Arial without reason
- **Clichéd colors**: Random Tailwind defaults, unsaturated grays
- **Predictable layouts**: Identical card grids, centered everything
- **Cookie-cutter components**: Default UI library styling
- **Lack of context**: Design that could be for any product

## Implementation Checklist

- [ ] Design framework (4 elements) established
- [ ] Typography system defined
- [ ] Color palette with CSS variables
- [ ] Responsive strategy documented
- [ ] Key animations identified
- [ ] Accessibility considerations addressed
- [ ] Differentiation element implemented

## Key Principle

> "Choose a clear conceptual direction and execute it with precision. Bold maximalism and refined minimalism both work—the key is intentionality, not intensity."

## Examples

### Example 1: Dashboard with Brutalist Tone

```css
:root {
  --color-bg: #000;
  --color-text: #fff;
  --color-accent: #ff0;
  --font-display: 'Space Mono', monospace;
  --font-body: 'JetBrains Mono', monospace;
}

.dashboard {
  background: var(--color-bg);
  border: 4px solid var(--color-text);
}

.stat-card {
  border: 2px solid var(--color-text);
  padding: 2rem;
  position: relative;
}

.stat-card::before {
  content: '';
  position: absolute;
  top: -8px;
  left: -8px;
  right: 8px;
  bottom: 8px;
  border: 2px solid var(--color-accent);
  z-index: -1;
}
```

### Example 2: Landing Page with Luxury Tone

```css
:root {
  --color-bg: #faf9f7;
  --color-text: #1a1a1a;
  --color-accent: #c9a962;
  --font-display: 'Playfair Display', serif;
  --font-body: 'Source Sans 3', sans-serif;
  --transition-smooth: cubic-bezier(0.4, 0, 0.2, 1);
}

.hero-text {
  font-family: var(--font-display);
  font-size: clamp(3rem, 8vw, 7rem);
  letter-spacing: -0.02em;
  line-height: 1.1;
}

.cta-button {
  background: transparent;
  border: 1px solid var(--color-text);
  padding: 1rem 2.5rem;
  transition: all 0.4s var(--transition-smooth);
}

.cta-button:hover {
  background: var(--color-text);
  color: var(--color-bg);
  letter-spacing: 0.1em;
}
```

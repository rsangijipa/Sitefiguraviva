# Home Tree and Experience Modal Design

## Goal

Remove the decorative `HeroAmbience` component from the homepage hero, eliminate the visual jump between the tree poster and the branded 3D tree, and open the full tree experience in an accessible rounded modal.

## Current behavior

- `HeroSection` mounts one `HeroTree3D` instance.
- `HeroTree3D` displays `hero-tree-poster.webp` before the 3D scene is ready. That poster has no brand lettering; the 3D scene separately loads the two transparent brand layers.
- `HeroAmbience` is mounted behind the hero content.
- The expand link opens the standalone HTML experience in a new tab.

## Design

1. Remove `HeroAmbience` from `HeroSection`, then delete its component and stylesheet. Keep the separately requested blurred `fundohero.jpeg` backdrop intact.
2. Keep the current single 3D tree. Update the fallback presentation by layering the existing transparent brand text and brand viva WebP assets over the poster, aligned to the positions and aspect ratio used by `hero-tree-scene.js`. Keep the fallback visible until the first 3D frame is rendered; then fade it out.
3. Replace the expand link with a button that opens an accessible native `<dialog>`. The dialog contains the standalone experience at `/ambientes-html/arvore-figura-viva.html`, has rounded corners, responsive sizing, a labeled header, and a visible “Sair” button. “Sair” and Escape close the dialog and return focus to the opener. Lock body scrolling while open and restore it on close. Include a separate link for opening the experience in a new tab.
4. Keep iframe loading isolated from the homepage tree canvas. The experience runs only while the dialog is open, and closing it removes the iframe so its resources can stop.

## Accessibility and responsive behavior

- Use native modal dialog semantics, an accessible title, a clear close button with at least a 44px target, keyboard Escape handling, and focus restoration.
- Keep the iframe title descriptive and provide an external new-tab fallback.
- On small screens, the dialog uses nearly the full viewport with safe margins; the close control remains visible and the iframe body can occupy the remaining height.
- Respect reduced motion for visual transitions.

## Verification

- Unit tests cover fallback branding state and modal open, close, Escape, focus restoration, and iframe source.
- Typecheck and lint pass.
- Browser check verifies exactly one home tree instance, branded fallback before readiness, fallback hidden after the first 3D frame, and working modal on desktop and mobile.
- Visual approval requires analyzing a real browser capture; otherwise status is explicitly NOT VALIDATED.

## Scope

No changes to the standalone tree experience itself, its content, or other site modal systems. The original blurred hero backdrop remains unchanged.

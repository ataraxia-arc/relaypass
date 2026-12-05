# EtherPass visual system

The authoritative specification is [style.md](/style.md) at the repository root, implemented by the tokens in `src/styles.css`. This file keeps the landing-mask defect note and must not reintroduce the retired ring.

## Defect: landing content fading to black

Root cause: `.marketing-grid` applied `mask-image` to the element that contained the page copy. The mask faded that element to transparent toward its lower edge, so “Built for the applications that check access.” became unreadable. Scroll position did not reset the mask. It was not an opacity animation, Intersection Observer, or Three.js overlay.

Fix: the grid is a `::before` decoration only. Its mask cannot affect text.

## Type

- Display: Inter Tight, with SF Pro Display when the system provides it.
- Body: Inter, 16px, line-height 1.5.
- Marketing headlines: fluid, about 44–88px.
- Workspace titles: 28–36px.

## Color

Use the Electric Dream tokens in `src/styles.css`: canvas `#090A0F`, surface `#12141C`, raised `#191C26`, text `#F5F7FA`, secondary `#A7AAB7`, mint `#03F2D8` through pink `#E15CC2`.

## Mark and object

The mark is three offset rounded rectangles. The hero object is a three-layer glass pass, not a ring.

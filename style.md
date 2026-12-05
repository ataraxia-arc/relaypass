# RelayPass visual system

Definitive frontend specification for the Electric Dream reconstruction. Tokens in `src/styles.css` are the implementation source. This file records decisions separately from reference measurements.

## Reference inspection

Arbitrum, Apple, Linear, Stripe, Vercel, and Base were requested as compositional references. Automated capture of arbitrum.io previously returned a Cloudflare interstitial. Those images in `docs/design/reference/blocked-cloudflare-*` are evidence of the block, not measurements. No font size, spacing, or color from that interstitial is treated as an Arbitrum value.

This environment did not complete a fresh authenticated visual pass of those marketing sites during this reconstruction. Design decisions below come from the Electric Dream specification, not from fabricated pixel measurements.

## Component research

shadcn-style primitives are built on the Radix packages already in the repo: dialog, tabs, accordion. beUI, Rare UI, Beautiful UI, Transitions.dev, and Stageshow were inspected as design references only. They were not installed. No paid kits were purchased.

Adopted equivalents:

| Interface | Implementation |
|---|---|
| Marketing navigation | Custom header on the existing route links |
| Hero CTA | Porcelain pill with a 180ms lift |
| Membership pass | Original three-layer WebGL pass, plus a CSS spectral pass for secondary cards |
| Cross-chain visualization | Original SVG beam with selectable Base / Reactive / Ethereum stages |
| Use cases | Radix Tabs |
| Checkout | Existing route, unchanged |
| My Passes | Existing wallet reads, spectral empty/owned treatment where rendered |
| Relay Arcade | Faceted spectral crystal |
| Developer code | Local code panel with copy and language switch |
| Footer CTA | Spectral closing band |

## RelayPass decisions

Neutrals carry the workspace. The spectral palette is concentrated in the signature pass, the cross-chain beam, the crystal, and the closing band. Approximate balance: dark neutral field, spectral color on artwork, high-intensity light only on the pass and crystal.

| Token | Hex | Use |
|---|---|---|
| Obsidian | `#090A0F` | Page background |
| Surface | `#12141C` | Bands and panels |
| Raised | `#191C26` | Active nav, chips |
| Line | `#272A35` | Borders |
| Porcelain | `#F5F7FA` | Primary text and solid buttons |
| Secondary | `#A7AAB7` | Supporting text |
| Electric Mint | `#03F2D8` | Origin layer, focus |
| Ion Cyan | `#02CFEC` | Rim light |
| Electric Blue | `#169EF4` | Spectral mix |
| Cobalt | `#3F66ED` | Coordination layer |
| Dream Violet | `#7A61E9` | Beam midpoint |
| Orchid | `#B05ED9` | Mix |
| Electric Pink | `#E15CC2` | Destination layer |

Typography uses licensed faces. SF fonts are not redistributed.

- Display: Inter Tight
- Text: Inter
- Mono: IBM Plex Mono
- Editorial italic: Source Serif 4, used once in the creator use case

Fluid type:

- Hero: `clamp(2.75rem, 6.4vw, 5.5rem)` targeting about 88px at 1440
- Section: `clamp(2.125rem, 4vw, 3.5rem)`
- Body: 16px / 1.5
- App headings stay inside the existing `Page` scale, smaller than marketing

Layout:

- Marketing shell max 1120–1200px
- Gutters `clamp(1.25rem, 4vw, 4rem)`
- Header 68px marketing, 56px app
- Sidebar 248px, collapsible
- Section spacing `clamp(3.5rem, 7vw, 7rem)`

Motion targets: hover 160–220ms, section content stays visible without scroll-driven opacity masks. `prefers-reduced-motion` stops the beam, crystal pulse, and CTA transform. The WebGL pass pauses offscreen and under reduced motion.

## The Ether Pass

Three offset translucent sheets, about 1.6:1, with a thin metal edge. Front sheet carries the wordmark. Pink sits back, cobalt in the middle, mint in front. Studio key light plus cyan and violet rims. Restrained bloom on desktop only. Pointer tilt returns with a damped follow. It is not a torus.

The navigation mark is the same three-layer geometry as an SVG. The wordmark is `relaypass.`

## Logos

- Ethereum, ENS, Coinbase: Simple Icons
- MetaMask, Rabby, Rainbow, Trust, WalletConnect, Coinbase Wallet: RainbowKit wallet artwork
- Base: the public blue circle
- Reactive: favicon retrieved from reactive.network

These identify public infrastructure. They are not partnership claims.

## Navigation

Active state is derived from the current pathname, not from a second highlight that can drift from the outlet. The outlet is keyed to the path. Sidebar links are not text-selectable, which was the likely cause of a highlight that moved while the page did not.

---
version: alpha
name: Shortscut
description: >-
  Shortscut is a launch video and social content agency for fast-growing tech startups and established brands, producing
  short-form storytelling that earns organic reach. The identity pairs a warm off-white canvas with heavy black
  grotesque display type and a single vivid orange-red accent.
logo:
  src: https://www.masumi.network/tools/design-md/api/logo-assets/ab504a4850d6b9a8572c0234935c9142
  mark: https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6a851d167f3a6e12e2431d0b_Favicon%20White.png
  alt: Return to home
colors:
  surface: '#fefcf6'
  surface-dim: '#eae9e5'
  surface-bright: '#fefcf6'
  surface-container-lowest: '#fefcf6'
  surface-container-low: '#fafafa'
  surface-container: '#eae9e5'
  surface-container-high: '#dddddd'
  surface-container-highest: '#cccccc'
  on-surface: '#161716'
  on-surface-variant: '#111111'
  inverse-surface: '#161716'
  inverse-on-surface: '#fefcf6'
  outline: '#817f79'
  outline-variant: '#cccccc'
  surface-tint: '#ff4500'
  primary: '#ff4500'
  on-primary: '#111111'
  primary-container: '#ff4500'
  on-primary-container: '#111111'
  inverse-primary: '#ff8a5c'
  secondary: '#131313'
  on-secondary: '#fefcf6'
  secondary-container: '#eae9e5'
  on-secondary-container: '#131313'
  tertiary: '#817f79'
  on-tertiary: '#111111'
  tertiary-container: '#eae9e5'
  on-tertiary-container: '#161716'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#410002'
  primary-fixed: '#ffdbcf'
  primary-fixed-dim: '#ffb59b'
  on-primary-fixed: '#3a0b00'
  on-primary-fixed-variant: '#8a2a00'
  secondary-fixed: '#e4e2dd'
  secondary-fixed-dim: '#c8c6c1'
  on-secondary-fixed: '#1b1c1a'
  on-secondary-fixed-variant: '#474744'
  tertiary-fixed: '#e8e6e1'
  tertiary-fixed-dim: '#cccac5'
  on-tertiary-fixed: '#1d1c19'
  on-tertiary-fixed-variant: '#4a4843'
  background: '#fefcf6'
  on-background: '#161716'
  surface-variant: '#eae9e5'
typography:
  display:
    fontFamily: Gt Standard
    fontSize: 17.5px
    fontWeight: 600
    lineHeight: 21px
    letterSpacing: '-0.175px'
  headline-lg:
    fontFamily: Gt Standard
    fontSize: 120px
    fontWeight: '700'
    lineHeight: 108px
    letterSpacing: '-0.04em'
  headline-md:
    fontFamily: Gt Standard
    fontSize: 120px
    fontWeight: 700
    lineHeight: 108px
    letterSpacing: '-4.8px'
  title-lg:
    fontFamily: Gt Standard
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: '-0.02em'
  body-lg:
    fontFamily: Gt Standard
    fontSize: 17.5px
    fontWeight: '600'
    lineHeight: 21px
    letterSpacing: '-0.01em'
  body-md:
    fontFamily: Gt Standard
    fontSize: 17.5px
    fontWeight: 600
    lineHeight: 21px
    letterSpacing: '-0.175px'
  label-md:
    fontFamily: Gt Standard
    fontSize: 17.5px
    fontWeight: '600'
    lineHeight: 21px
    letterSpacing: '-0.01em'
  label-sm:
    fontFamily: Geist Mono
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 14px
    letterSpacing: 0.02em
rounded:
  sm: 2.4px
  DEFAULT: 4px
  md: 4px
  lg: 16px
  xl: 16px
  full: 9999px
spacing:
  unit: 4px
  xs: 4px
  sm: 8px
  md: 10px
  lg: 12px
  xl: 16px
  gutter: 16px
  container-max: 940px
elevation:
  sm: '0 0 0 1px #0000001a, 0 1px 3px #0000001a'
  md: '0 0 0 0.125em #131313'
  lg: '0 0 0 0.125em #ff4500'
layout:
  containerMaxWidth: 940px
  gridColumns: 12
components:
  button-primary:
    backgroundColor: '{colors.surface-container}'
    textColor: '{colors.on-surface}'
    typography: '{typography.label-md}'
    rounded: '{rounded.DEFAULT}'
    padding: '{spacing.md}'
    height: 48px
  button-primary-hover:
    backgroundColor: '{colors.primary}'
    textColor: '{colors.on-primary}'
  button-secondary:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.on-surface}'
    typography: '{typography.label-md}'
    rounded: '{rounded.DEFAULT}'
    padding: '{spacing.md}'
    height: 40px
  button-secondary-hover:
    backgroundColor: '{colors.primary}'
    textColor: '{colors.on-primary}'
  button-focus-ring:
    backgroundColor: transparent
    textColor: '{colors.on-surface}'
    rounded: '{rounded.DEFAULT}'
  nav-link:
    backgroundColor: transparent
    textColor: '{colors.on-surface}'
    typography: '{typography.body-md}'
    padding: '{spacing.xs}'
  nav-link-hover:
    backgroundColor: transparent
    textColor: '{colors.primary}'
  tag-pill:
    backgroundColor: transparent
    textColor: '{colors.on-surface}'
    typography: '{typography.label-sm}'
    rounded: '{rounded.full}'
    padding: '{spacing.xs}'
  tag-pill-hover:
    backgroundColor: '{colors.on-surface}'
    textColor: '{colors.surface}'
  card:
    backgroundColor: '{colors.surface-container-low}'
    rounded: '{rounded.lg}'
    padding: '{spacing.xl}'
  card-hover:
    backgroundColor: '{colors.surface-container-high}'
  input-field:
    backgroundColor: '{colors.surface-container-low}'
    textColor: '{colors.on-surface}'
    typography: '{typography.body-md}'
    rounded: '{rounded.DEFAULT}'
    padding: '{spacing.sm}'
  list-item:
    backgroundColor: transparent
    rounded: '{rounded.DEFAULT}'
    padding: '{spacing.sm}'
  list-item-hover:
    backgroundColor: '{colors.surface-container}'
    textColor: '#111111'
  badge:
    backgroundColor: '{colors.primary}'
    textColor: '{colors.on-primary}'
    typography: '{typography.label-sm}'
    rounded: '{rounded.full}'
    padding: '{spacing.xs}'
---

## Overview

Shortscut is a launch video and social content agency serving fast-growing tech startups and established brands, with proof points drawn from Replit, Cognition, Buldak and Stan. The aesthetic is an Editorial Grotesque movement: a warm off-white canvas (#fefcf6), oversized heavy black display type set at 120px / 700 weight with -0.04em tracking, and a single orange-red accent (#ff4500) that marks every action. The emotional response is confident, energetic and unfussy, as if the page itself were a well-cut short-form clip.

The voice is direct, punchy and outcome-led, favoring claims over adjectives and metrics over promises. Vocabulary leans on verbs of attention ('scroll past', 'go viral', 'without getting lucky'). Example sentence: "We create videos people can't scroll past."

## Colors

The palette is deliberately near-monochrome. Primary (#ff4500) is reserved for calls to action, the live navigation marker, inline highlights such as 'Over 4 billion organic views', and focus states; it should never tint body copy. Secondary (#131313) carries the solid black button fill and the heavy display headlines. Tertiary (#817f79) is the dim grey used for secondary captions and metadata. The base surface is #fefcf6 with #eae9e5 used for inset buttons and quiet containers, and #161716 as the on-surface text color. Keep the accent to under roughly 5% of any viewport so that it reads as a signal rather than decoration.

## Typography

A single grotesque family (Gt Standard) carries the hierarchy through weight and scale rather than through a second face. Display and headline levels run at 120px / 700 with 108px line height and -0.04em tracking, producing tight, poster-like blocks. Body and label text drops to 17.5px / 600 with 21px line height and -0.01em tracking so that small UI copy stays dense and legible. Geist Mono is reserved for tag pills and technical metadata at 12px / 500 with 0.02em tracking, giving a clear editorial-versus-technical contrast. Apply the tight display tracking only above 60px; below that, keep tracking near -0.01em to avoid collisions.

## Layout

The grid is fixed, centered at a 940px container max-width with a 12-column model and 16px gutters, with a full-bleed hero beneath the nav. The hero headline wraps across three optically centered lines with generous vertical breathing room, typically around 120px of padding above and below. Use the lg (12px) and xl (16px) spacing steps for intra-component rhythm and reserve larger jumps for section separation. Logo trust strips sit on a single horizontal rail with equal gaps between marks.

## Elevation & Depth

Depth is nearly absent. Surfaces are separated by tone shifts between #fefcf6 and #eae9e5 rather than by shadow. Where a lift is needed, the system uses a hairline ring: box-shadow 0 0 0 1px #0000001a combined with 0 1px 3px #0000001a. Focus states use an outline ring of 0.125em offset by -0.125em, rendered as box-shadow 0 0 0 0.125em currentColor.

## Shapes

The shape language is Soft-Technical: small radii on controls and large radii on containers. Buttons and inputs use a 4px (0.25rem) corner, feature tiles and cards use 16px (1em), and tag pills and status dots use full 9999px rounding. The contrast between tight controls and generous cards keeps interactive elements precise while letting content surfaces feel friendly.

## Components

### Action Elements
Primary buttons use a #eae9e5 fill with #161716 label text at 17.5px / 600 and a 4px radius. On hover the fill shifts to #ff4500 with white text over 450ms using cubic-bezier(0.625, 0.05, 0, 1), and the orange shine ignites over 100ms with a 200ms delay. Pressed state scales the background to 0.955 x 0.925 over 150ms. Focus rings draw a 0.125em outline in the current text color offset by -0.125em.

### Containers & Surfaces
Cards sit on #fafafa or #eae9e5 with 16px radius and 16px internal padding. Hover lifts the surface to #dddddd over 450ms. Keep borders to 1px hairlines at #cccccc only where tone shifts alone are insufficient.

### Inputs & Interaction
Input fields use #fafafa with 4px radius and 8px vertical padding. Focus follows the global ring rule. Navigation l

## Do's and Don'ts

**Do**
- Do use #ff4500 only for actions, active navigation and key metric highlights.
- Do keep display headlines at 120px / 700 with -0.04em tracking on the hero.
- Do separate surfaces with tone shifts between #fefcf6 and #eae9e5 before reaching for shadows.
- Do pair Gt Standard with Geist Mono for tags and technical metadata only.

**Don't**
- Don't introduce a second brand accent beside #ff4500.
- Don't apply soft drop shadows; the system relies on hairline rings and tone.
- Don't set body copy below 17.5px / 600 in marketing sections.
- Don't use the accent for decorative backgrounds or large filled panels.

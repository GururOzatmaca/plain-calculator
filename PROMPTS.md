# Prompts

Prompts used with Claude Code, summarized by stage.

## Planning

- Shared the assignment and asked for a plan before any code: decisions and order of work only.
- Chose the stack: Go standard library backend; Vite, React, TypeScript and Vitest frontend; power, square root and percent; Dockerfile; GitHub Actions CI.
- Asked for a Docker-only toolchain so neither I nor the reviewers need a local Go or Node installation.
- Asked for a step-by-step build, reviewing each file before it was committed instead of generating everything at once.

## Backend

- Asked how "28 percent of 78" should work; chose a unary percent (`x / 100`), matching handheld calculators.
- Approved rejecting `null` operands with a 400 instead of silently treating them as 0.
- Questioned whether the design was a monolith or a microservice; kept one stateless service that can also be deployed without the frontend.

## Frontend

- Asked for current industry conventions on folder structure; chose co-located tests and folders by concern.
- Requested leading-minus input (`− 5 × 6`) and an expression line above the result.
- Requested an HTML mockup before implementation, with a dark default and a light theme, then iterated on the palette, background and accent color.
- Pushed back on a single global stylesheet as not scalable; moved to CSS Modules per component, keeping only theme tokens global.
- Reported a text flicker when switching themes; fixed with the View Transitions API.

## Reviews

- Requested independent blind reviews of the folder structure and the code, and applied the findings: Enter on focused buttons, focus loss while loading, display precision, display while loading, 413 handling and theme double-clicks.
- Requested a blind review of the Docker, Compose and Makefile setup, and applied the findings: isolated `node_modules`, `npm ci` in development, a port conflict, signal handling and `.dockerignore` gaps.
- Requested a blind review of the README against the code, and corrected the inaccuracies it found.

## Tooling

- Asked for a Compose development setup where both services stay live while editing.
- Asked for pinned versions: images pinned by digest, CI actions by commit, npm packages through `npm ci`.
- Asked to hide the long Docker commands behind short ones; chose a Makefile over shell scripts.
- Decided to document only the `make` commands so everyone runs the same toolchain.

## Documentation

- Asked for a professional, short README without redundancy.
- Asked for usage written as the command plus where the app runs.

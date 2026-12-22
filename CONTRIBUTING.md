# Contributing to Lyriic

Thank you for your interest in **Lyriic**!

## Reporting Issues & Suggestions

Please open a [GitHub Issue](https://github.com/jeetron1x/lyriic/issues) with:

- Your Windows version (10 or 11) and Lyriic release version.
- Steps to reproduce any bug, plus screenshots or error output when possible.

## Working on the Website

The showcase website lives in `website/`:

```bash
cd website
npm ci
npm run dev
```

Before submitting a pull request, run linting and the production build:

```bash
npm run lint
npm run build
```

## Pull Request Guidelines

- Keep PRs focused on a single fix or enhancement.
- Describe the change clearly and mention how you tested it.
- Do not commit secrets or local build artifacts.

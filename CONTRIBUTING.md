# Contributing to Relay

Thanks for your interest in making Relay better. Contributions of all sizes are
welcome, including bug reports, accessibility improvements, documentation, and
focused feature proposals.

## Before you start

- Search existing issues and pull requests to avoid duplicating work.
- For substantial changes, open an issue first to discuss the approach.
- Please keep the project dependency-free unless a dependency is essential.

## Development setup

Relay is a static HTML, CSS, and JavaScript app. No install or build step is
required.

```bash
git clone https://github.com/hi897239/Jssjs.git
cd Jssjs
python3 -m http.server 4173
```

Visit [http://localhost:4173](http://localhost:4173) and make your changes.

## Check your changes

There is no automated test suite yet. Before submitting, please:

1. Run `node --check app.js` to catch JavaScript syntax errors.
2. Open the app in a browser and test the affected flow.
3. Check the dashboard and editor at both desktop and mobile widths.
4. For handoff changes, verify create, edit, save, search, filter, share, and
   import behavior as applicable.
5. Review the browser console for errors.

## Pull requests

- Keep changes focused and explain the problem and solution in the PR description.
- Include steps to reproduce or verify behavior when relevant.
- Update the README or other documentation when behavior changes.
- Do not include real credentials, private handoff contents, or other sensitive
  data in code, issues, screenshots, or example packets.
- Be respectful and constructive in discussion and review.

## Reporting issues

Use the bug report or feature request issue template. Include enough detail to
reproduce a bug, but remove personal or sensitive data first.

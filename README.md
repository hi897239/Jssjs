# Relay

**Clear handoffs for work that doesn't happen all at once.**

Relay is a free, open-source, local-first handoff tool for async teams,
freelancers, and anyone who needs to pause work without losing context. Capture
what's done, where things stand, blockers, and the exact next step in one
shareable packet.

## Why Relay?

Work often gets handed off through scattered chat messages, stale documents, or
someone's memory. Relay gives each handoff a simple structure so the next person
can pick up with less back-and-forth. It runs entirely in your browser: packets
are saved to local browser storage, with no account or server required.

## Features

- Create and edit structured handoff packets
- Record status, owner, resume date, confidence, context, risks, and next steps
- Search and filter saved packets
- Share a packet as a self-contained URL, or print it to PDF
- Export and import JSON backups of your saved packets
- Save packets locally in the browser—no account required
- Responsive layout and keyboard-accessible packet cards

## Screenshot

![Relay dashboard showing a sample work handoff](docs/relay-dashboard.png)

## Run locally

Relay is a static website with no build step or package dependencies.

1. Clone this repository:

   ```bash
   git clone https://github.com/hi897239/Jssjs.git
   cd Jssjs
   ```

2. Start a local web server:

   ```bash
   python3 -m http.server 4173
   ```

3. Open [http://localhost:4173](http://localhost:4173).

You can also open `index.html` directly in a modern browser.

## Privacy note

Saved packets stay in the browser's local storage on the device where they were
created. A share link contains the packet's contents in its URL fragment; anyone
you share that link with can read the packet. Do not put passwords, access
tokens, or other secrets in a handoff. Clearing browser data removes locally
saved packets. Use **Export backup** on the dashboard to save a copy, and
**Import backup** to restore or merge packets on another browser. Imports skip
packets whose IDs are already present and reject invalid backup files.

## Contributing

Contributions, bug reports, and ideas are welcome. Please read
[CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. You can use
the GitHub issue templates to report a bug or propose a feature.

## License

Relay is released under the [MIT License](LICENSE).

# Project Tracker

A lightweight, responsive development workspace by [LowTideCoder](https://github.com/lowtidecoder).

[Launch dashboard](https://lowtidecoder.github.io/Project-Tracker/) · [Privacy](PRIVACY.md) · [Terms](TERMS.md)

## Features

- Project dashboard, status filters, search and deadlines
- Editable tasks, release notes, hosting links, issue and PR links
- GitHub activity: recent commits, pull requests, issues and releases
- Five-minute in-memory activity cache
- Local browser storage and JSON backup import/export
- Responsive dark interface with keyboard focus and button animations

## Integration

The browser-side JavaScript interface is `window.ProjectTrackerAPI.githubActivity("owner/repo")`. It returns grouped recent activity with titles and links. It uses GitHub's public REST API and requires no embedded credentials. This is an in-page interface, not a remotely callable hosted API. External AI clients should use GitHub's REST API directly until a separate authenticated service is available.

## Hosting

Serve `index.html` using GitHub Pages. No build step or database is required.

## Data and limitations

Project data is stored in your browser; it does not sync across devices. Public GitHub API requests are subject to rate limits. Private repository access is not supported. GitHub activity includes all authors, not just the account owner.

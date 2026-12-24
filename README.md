# Project Tracker 2.0

[Live developer dashboard](https://lowtidecoder.github.io/Project-Tracker/) · [Portfolio](https://github.com/lowtidecoder/lowtidecoder/tree/main/portfolio) · [Privacy](PRIVACY.md) · [Terms](TERMS.md)

A read-only public GitHub activity dashboard for LowTideCoder. Automatically discovers public repositories, displays recent public events, stars, forks, languages and last push dates. Expand a repository for recent commits, pull requests, issues and releases. Search and filter original projects, forks and archived repositories.

## Architecture

Static HTML, CSS and JavaScript on GitHub Pages. Public GitHub REST API, five-minute refresh while visible, and in-memory repository activity caching. No credentials, database or paid backend. Public events can be delayed; API rate limits apply. Private repositories and unpushed local changes are not visible.

## Integration

`window.ProjectTrackerAPI.githubActivity('owner/repo')` returns four settled results for commits, pull requests, issues and releases. This is a browser interface, not an externally hosted API.

## Migration

Version 2 removes manual editing and no longer reads or writes the old local project data. Existing browser storage is not deleted.

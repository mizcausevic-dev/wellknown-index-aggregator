# Security Policy

`wellknown-index-aggregator` is an offline transformer. It reads JSON files from
a local directory you point it at and emits an aggregated index + integrity
findings. It performs no network calls and does not invoke any LLM.

It reads only fields a Kinetic Gain disclosure already exposes (version keys,
ids, references). It does not validate document content against external
schemas. Treat the emitted index as the front-door surface it implies — review
the docs it lists before publishing the index.

## Supported versions

Only the latest tagged release is supported.

## Reporting a vulnerability

Please use GitHub Security Advisories for private disclosure:

- [Open a security advisory](https://github.com/mizcausevic-dev/wellknown-index-aggregator/security/advisories/new)

Do not file public issues for security reports.

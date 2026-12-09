# Contributing

Contributions that improve procurement data quality, explainability, accessibility, security, or documentation are welcome.

## Development setup

Install Go 1.25 or later, Node.js 24 or later with Corepack and pnpm 10.6.3, Python 3.12 or later, and uv. Then run:

```bash
git clone https://github.com/ranajahanzaib/federal-contract-bid-intel.git
cd federal-contract-bid-intel
make setup
make dev
```

The local web application and scoring API run without PostgreSQL. The browser-local company profile, opportunity records, and assessments are not secure storage and should not contain confidential information.

## Changes

For a substantial change, open an issue to discuss its scope before starting implementation. Keep pull requests focused, include tests for changed behavior, update affected documentation, and describe any data or security limitations.

Run the relevant checks before submitting a pull request:

```bash
make test
make lint
make build
```

Do not commit credentials, `.env` files, downloaded source partitions, or normalized local datasets. Use `.env.example` for configuration names and leave secret values empty.

# T-402. Load tests

| | |
|---|---|
| Phase | 4 |
| Specs | [11](../specs/11-delivery-and-quality.md) |
| Depends on | T-301, T-302, T-303, T-304, T-305 |
| Unblocks | T-403 |
| Model | strong |
| Size | S |
| Branch | `feature/T-402-load-tests` |

## Owns

You may create and edit only these paths:

- `e2e/load/**`
- `docs/performance.md`

## Do

1. k6 scripts and a generator of a year of data.
2. Measure, find the slowest part, improve it through its owner, and measure again. Keep both numbers.

## Acceptance criteria

Each one has a test with its id in the name.

- **AC-11-06** The performance goals are measured and written in the README.

## Verify

Run it and paste the result in the pull request.

- [ ] `docs/performance.md` has conditions, commands and results, so anyone can repeat it.
- [ ] The *Definition of done* in `AGENTS.md`

# T-109. Deployment

| | |
|---|---|
| Phase | 1 |
| Specs | [11](../specs/11-delivery-and-quality.md) |
| Depends on | T-004 |
| Unblocks | T-305 |
| Model | standard |
| Size | M |
| Branch | `feature/T-109-deployment` |

## Owns

You may create and edit only these paths:

- `infra/**`
- `.github/workflows/deploy.yml`
- `docs/runbook.md`

## Do

1. Images for amd64 and arm64, `compose.prod.yml`, Caddyfile, `demo` and `prod` environments.
2. Automatic deployment of `demo`, manual for `prod`, with health check and return to the previous version.
3. Nightly backup and a restore script. Runbook: deploy, go back, restore, change secrets, read logs.

## Acceptance criteria

Each one has a test with its id in the name.

- **AC-11-04** A backup is restored in an empty database and the application starts.
- **AC-11-07** A failed deployment goes back on its own.

## Verify

Run it and paste the result in the pull request.

- [ ] Deploy, break a version on purpose and see it go back.
- [ ] Restore a backup into an empty database and write the date in the runbook.
- [ ] The *Definition of done* in `AGENTS.md`

## Notes

- Needs a VM and a domain: see `docs/human-checklist.md`. Until they exist, prove it with Docker on the local machine and say so.

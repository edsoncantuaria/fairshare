# Contributing

```sh
npm install
npm run check      # typecheck, lint, format:check, jest
npm run web        # run the app in the browser
```

Rules: money is always integer minor units; domain logic lives in `src/domain` with a test beside it in `tests/domain`; every user-facing string needs English, Portuguese and Spanish; keep files under 300 lines and functions under 40. Commits look like `area: subject` (for example `settle: handle three-decimal currencies`). PRs follow the template: Why, How, Test plan, Screenshots.

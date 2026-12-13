# Contributing

Thanks for helping with Codual Constellation.

- **Bugs and ideas:** open an [issue](https://github.com/codual-ai/constellation/issues).
- **Pull requests are welcome.** For anything larger than a small fix, open an issue first so we can agree on it.
  Keep each pull request to one thing, add a test for what you change, and run the checks below.
- **Security problems:** don't open an issue. See [SECURITY.md](SECURITY.md).

By taking part, you agree to the [Code of Conduct](CODE_OF_CONDUCT.md).

## Checks

CI runs these; run them before a pull request. You need Node 22.12 or later and pnpm.

```sh
pnpm install
pnpm check
pnpm build
```

`pnpm check` runs `lint`, `typecheck` and `test`, and `pnpm format` fixes formatting. None of these needs Xcode.

## Test a code change without Xcode

For a code check change, edit `packages/code/src/` and add an assertion to
[the code check tests](packages/code/tests/check.test.ts). The tests use `writeApp()` from
[the sample notes app](packages/code/tests/helpers/notes-app.ts) to write plain Swift files to a temporary
directory. Pass file overrides to `writeApp()` when your case needs different source. `readCode()` reads
these files and `checkMap()` checks a fixture map against them without building or launching an app.

After `pnpm install`, run just this test file from the repository root:

```sh
pnpm exec vitest run packages/code/tests/check.test.ts
```

This check needs Node and pnpm only. It does not start a simulator, Xcode, or a coding agent.

## Try a live exploration

Exploring your own app is a separate check. It needs macOS, Xcode, an iOS simulator runtime, and a supported
coding agent installed and signed in. If you have those set up, run the command you built:
`node apps/cli/dist/cli.js explore path/to/MyApp`.

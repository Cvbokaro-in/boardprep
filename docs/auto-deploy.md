# Auto-deploy to the school PC

Merge code to `main` on GitHub and the school PC updates the site by itself.

```
You merge to main
      |
GitHub tells the "runner" on the school PC
      |
Runner builds a NEW image from the code      (unchanged steps are reused, so it is fast)
      |
Runner starts the new image on port 3100 and checks /api/health and /login
      |-- fails -> stop. The live site is never touched. The Actions page shows a red cross.
      |
Runner swaps the live site to the new image
      |
Runner checks the live site answers
      |-- fails -> puts the previous image back automatically
      |
Done (old unused images are cleaned up)
```

Files: `.github/workflows/deploy.yml` (the trigger), `scripts/deploy.ps1` (the steps), `compose.yaml` (how the container runs).

## One-time setup on the school PC

Do this once, on the school PC.

1. **Docker Desktop** installed, with "Start Docker Desktop when you sign in" turned on and the WSL 2 backend. Turn off sleep, and set Windows Update "active hours" so it does not restart in school time.
2. **Git** installed (`git --version` works in PowerShell).
3. **Put your secret settings in one place:** create `C:\boardprep\.env` and copy your real `.env` into it. This file stays on the school PC only and is never uploaded to GitHub. (To use another place, set the `BOARDPREP_ENV_FILE` environment variable.)
4. **Stop the old way of running the site, once.** In the old project folder run `docker compose down`. The new setup needs port 3000 free. The script stops with a clear message if the port is still taken.
5. **Install the runner.**
   - On GitHub open the repo, then Settings, Actions, Runners, New self-hosted runner, and choose Windows x64.
   - GitHub shows a few commands with a one-time token. Run them in PowerShell in a folder such as `C:\actions-runner`.
   - When it asks for labels, add `boardprep`. The labels the workflow needs are `self-hosted`, `windows` and `boardprep`. The `config.cmd` line looks like this (use the url and token GitHub shows you):

     ```powershell
     .\config.cmd --url https://github.com/bhargow-x9/school-practice-platform --token <TOKEN> --labels boardprep
     ```
   - Start it with `.\run.cmd`. To have it start by itself, either install it as a Windows service when `config.cmd` asks, or add a shortcut to `run.cmd` in the Startup folder. Docker Desktop must be running for deploys to work, so choose the way that matches how your PC signs in.
6. **Try it.** On GitHub open Actions, then "Deploy to school PC", then Run workflow. Watch it go green. The first run is slow because nothing is cached yet. Later runs are much faster.

## Everyday use

- Merge a pull request to `main`. The deploy starts by itself within seconds.
- Watch it on the Actions tab. Green tick: live. Red cross: the old version is still running, and the log says why.
- Two deploys never run at the same time. A second one waits.

## Undo the last deploy

The previous image is always kept. On the school PC, in the project folder (or the runner's `_work` folder):

```powershell
.\scripts\deploy.ps1 -Rollback
```

## Good to know

- **Secrets:** `.env` is copied into the build folder only to read settings. `.dockerignore` keeps it out of the image.
- **The test checks that the app starts and the login page answers.** It does not check every feature. A bug in a feature still goes live, so use the Rollback command when needed.
- **`NEXT_PUBLIC_*` settings are baked in at build time.** If you change them in `.env`, run a new deploy (Actions, Run workflow) so they take effect.
- **This repo is private,** which is what makes a self-hosted runner safe. If it is ever made public, do not run the runner for pull requests from forks. This workflow only runs on pushes to `main`.
- **Dry run:** `.\scripts\deploy.ps1 -DryRun` prints every step without changing anything.

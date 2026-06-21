# CoC7 Skill Autoupdater

A [Foundry VTT](https://foundryvtt.com/) module for the **Call of Cthulhu 7th Edition** (`CoC7`) system that adds a button to the **character sheet** to run skill development (improvement) rolls in batch.

- Tested against **Foundry VTT 11.315** and **CoC7 0.10.5**.
- Skills are detected **dynamically** from the actor, so **homebrew / custom skills** (and specializations) are included automatically — no fixed list.

## How it works

In Call of Cthulhu 7th Edition, to improve a skill you roll that skill: if you **fail** the roll, the skill value increases by **1D10**.

This module reuses the system's own `actor.developSkill()` logic. A button labelled **"Subir Habilidades" / "Improve Skills"** appears in the character sheet's title bar (owners only). Clicking it opens a dialog where you:

1. **Pick a skill** from a dropdown built live from the character's skills (incl. homebrew).
2. **Choose the number of attempts.**

The attempts are then executed **sequentially**: for each attempt the system rolls 1D100; on a failed skill roll it rolls 1D10 and adds it to the skill, posting a chat message per attempt. Because each attempt re-reads the (now increased) skill value, chained attempts compound correctly. A summary chat message is posted at the end (start% → end%).

## Installation

In Foundry, go to **Add-on Modules → Install Module** and paste the manifest URL:

```
https://github.com/pabloskiii/coc7SkillAutoupdater/releases/latest/download/module.json
```

Then enable **CoC7 Skill Autoupdater** in your world (with the CoC7 system active).

## Releasing (maintainers)

Distribution is via GitHub Releases. The manifest URL points at `releases/latest/download/module.json`, which is published automatically by the GitHub Action in [.github/workflows/release.yml](.github/workflows/release.yml) whenever a `v*` tag is pushed.

```bash
# from the repo root, after committing your changes
git tag v1.0.0
git push origin v1.0.0
```

The workflow injects the tag version and the correct download URL into `module.json`, zips the module, and attaches both `module.json` and `module.zip` to the release.

## License

MIT — see [LICENSE](LICENSE).

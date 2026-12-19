# VS Code, with the auto-closing pairs you choose

<!-- modjolt:generated start -->
<img src="images/modjolt-mark.png" alt="ModJolt" width="160">

**Official [ModJolt](https://github.com/modjolt/modjolt) mod.** ModJolt: you describe the feature you want in an app, Claude Code builds it, and ModJolt keeps it working when the app updates. Not endorsed by Microsoft or the VS Code project.

![VS Code with the auto-closing pairs mod in a Markdown file: typing a backtick closed it around npm test, an asterisk closed it around required, and an open parenthesis closed around settings, with the cursor before the closing one](images/auto-closing-pairs.png)

In [VS Code](https://github.com/microsoft/vscode) **1.151.0** each language decides which characters close themselves as you type: in Markdown a backtick or an asterisk does not. One setting, per language, chooses the pairs:

```json
"[markdown]": {
  "editor.language.autoClosingPairs": [["(", ")"], ["`", "`"], ["*", "*"]]
}
```

[150 people asked for this](https://github.com/microsoft/vscode/issues/38352), in a request open since November 2017 (counted on 2026-12-19).

**Get it.** Code - OSS 1.151.0 with this mod, next to your VS Code (your settings and extensions are not touched). On Linux x64:

```bash
curl -fsSL https://github.com/modjolt/vscode-auto-closing-pairs/releases/download/v1/code-oss-auto-closing-pairs-linux-x64.tar.gz | tar xz && ./VSCode-linux-x64/code-oss
```

[All downloads](https://github.com/modjolt/vscode-auto-closing-pairs/releases/latest): Linux x64, macOS (Intel; on Apple silicon it runs through Rosetta 2) and Windows x64. It is Code - OSS, not Microsoft's build: no Microsoft branding, telemetry or extension marketplace.

**Asked for in** [vscode #38352](https://github.com/microsoft/vscode/issues/38352).

## Install

**Runs on macOS.** Its checks need a browser, so they do not run on a Mac: ModJolt adds the mod and marks it NOT CHECKED ON THIS MAC. Not tried on Linux yet.

**1.** Once, in Claude Code:

```text
/plugin install modjolt --marketplace modjolt/modjolt
```

**2.** Paste:

```text
Give me microsoft/vscode with this exact mod: https://github.com/modjolt/vscode-auto-closing-pairs/tree/2db617f43ddc3f3cadc468916d82f9d66bfd35a4/auto-closing-pairs and nothing else. Use ModJolt from its Claude Code plugin; if ModJolt is not installed, stop and ask me to run /plugin install modjolt --marketplace modjolt/modjolt first. Use a fresh copy of the VS Code version the mod names. VS Code needs Node.js 24.22.3 and pnpm (corepack enable) on PATH before the install. After the install and before the import, run pnpm run build-fast once in that copy: it builds plain VS Code with VS Code's own command, outside ModJolt's isolation, and without it the import fails, because a first build writes files the isolation refuses. Then set the build command with modjolt config build 'mkdir -p .build/bin && corepack enable --install-directory .build/bin pnpm && PATH="$PWD/.build/bin:$PATH" node build/next/build-fast.ts'. Ask me to approve in a terminal where node -v prints v24.22.3. If the approval says the build folder could not be brought up to date, run pnpm run build-fast once more, with that Node.js, before the import. Show me what the mod changes and stop for my own approval before any third-party code runs. Then open the working app.
```

Nothing from the mod runs until you approve it in your own terminal. The link is pinned to commit `2db617f43ddc3f3cadc468916d82f9d66bfd35a4`.

## What it does and does not do

**The setting.** `editor.language.autoClosingPairs` is a list of pairs, each an opening and a closing character or string. Set under a language such as `[markdown]`, it replaces that language's own pairs for closing: typing the opening one adds the closing one after the cursor. Typing it with text selected wraps the selection, next to the pairs the language already wraps with. An empty list, `[]`, turns auto-closing off for that language. Not set, the default, the language keeps its own pairs. It applies at once, also in files already open.

**For closing it replaces, it does not add.** Pairs you leave out of the list stop closing as you type, so copy the language's own pairs you want to keep (for Markdown, `(`, `[`, `{` and `<`). Wrapping a selection with the language's own pairs keeps working.

**Limits.** Whether quotes and brackets close still follows `editor.autoClosingQuotes` and `editor.autoClosingBrackets`. Like the existing `editor.language.brackets`, it is meant to be set per language in `settings.json`. It is a change to the source, so it works in a VS Code you build yourself (Code - OSS), not in the one downloaded from Microsoft. Code - OSS does not come set up for Microsoft's extension marketplace.

**Without ModJolt.** It is an ordinary patch. With Node.js 24.22.3 and pnpm:

```bash
git clone --depth 1 -b 1.151.0 https://github.com/microsoft/vscode.git vscode-auto-closing-pairs-app
cd vscode-auto-closing-pairs-app
curl -fsSL https://raw.githubusercontent.com/modjolt/vscode-auto-closing-pairs/main/auto-closing-pairs/patch.diff | git apply
pnpm install --frozen-lockfile
pnpm run build-fast
./scripts/code.sh
```

**Until now** the way, shared in the request, was to edit the `language-configuration.json` of the built-in language inside VS Code's install folder, which every update overwrites.

**Tests.** The checks start VS Code's own server, open a file in Chrome, type characters with real keys on an empty line and read back the line and where the cursor is. In Markdown with the setting, a backtick and an asterisk close, a parenthesis still closes, a square bracket left out of the list no longer does, and an underscore typed on a selected word still wraps it, as Markdown already did. In plain text, where nothing closes or wraps by default, an asterisk in the list closes and wraps a selected word. In JavaScript, an empty list stops parentheses and quotes from closing. Added while a file is open, the setting applies at once. A guard checks that without the setting Markdown closes a parenthesis but not a backtick or an asterisk. VS Code's type check and its linter (oxlint) pass, and the eleven other VS Code mods' checks still pass with this one.

**Create.** Ask Claude to extend this mod and keep these checks. That stays on your machine until you share it.

**Share.** A mod you publish is a community mod under your name. It is not an official ModJolt mod.

## Checks and the tested code

| | Application runtime | Check record |
|---|---|---|
| macOS | Native. Installed, built and the feature tried on a Mac, 2026-12-19, with ModJolt 0.4.0-rc.6. | Its checks need a browser and do not run on a Mac when you add the mod. They passed on the maintainers' Mac when the mod was saved, 2026-12-19. Code: VS Code 1.151.0, mod tree `2db617f43ddc3f3cadc468916d82f9d66bfd35a4`. Evidence: `auto-closing-pairs/images/auto-closing-pairs.png` in that tree. Checks: `markdown`, `off`, `live`, `wrap`, `stock` and `keep`. |
| Linux | The app can run on Linux. | Not recorded. |

Checked with Node.js 24. Node.js 24.22.3 and pnpm. VS Code is large: about 5 GB on disk, and about 5 minutes to install and build on the Mac it was tested on. The download at the top needs neither Node.js nor ModJolt.

## Licence

Independent mod, not endorsed by Microsoft or the VS Code project; the code change follows VS Code's MIT licence ([UPSTREAM-LICENSE](auto-closing-pairs/UPSTREAM-LICENSE)); this repository's own files (checks, docs) are MIT ([LICENSE](LICENSE)).

Made with [ModJolt](https://github.com/modjolt/modjolt). Make the feature. Keep the change. Share the feature, not the fork.
<!-- modjolt:generated end -->

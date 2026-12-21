---
title: 'Develop new plugins'
---

## Use our plugin templates (optional)

We have plugin templates which automate plugin builds

- [studiorack-template-clap](https://github.com/studiorack/studiorack-template-clap)
- [studiorack-template-dpf](https://github.com/studiorack/studiorack-template-dpf)
- [studiorack-template-dplug](https://github.com/studiorack/studiorack-template-dplug)
- [studiorack-template-iplug](https://github.com/studiorack/studiorack-template-iplug)
- [studiorack-template-juce](https://github.com/studiorack/studiorack-template-juce)
- [studiorack-template-sf2](https://github.com/studiorack/studiorack-template-sf2)
- [studiorack-template-sfz](https://github.com/studiorack/studiorack-template-sfz)
- [studiorack-template-steinberg](https://github.com/studiorack/studiorack-template-steinberg)

Fork the template repos on GitHub, follow the instructions in the `README.md` to install and build your plugin.

To create the registry metadata for a plugin, run the interactive command and answer the prompts:

    studiorack plugins create

## Adding your plugin to StudioRack

StudioRack installs packages from the [Open Audio Stack registry](https://github.com/open-audio-stack/open-audio-stack-registry). Add your plugin there and it can be installed by StudioRack and any other compatible tool. There are three ways to submit it:

1. Fill in the form on the [Open Audio Stack website](https://open-audio-stack.github.io/open-audio-stack-site), which generates the metadata for you.
2. Point a coding agent at the registry's [AGENTS.md](https://github.com/open-audio-stack/open-audio-stack-registry/blob/main/AGENTS.md).
3. Add the files by hand, as described below.

Create a fork of the [open-audio-stack-registry](https://github.com/open-audio-stack/open-audio-stack-registry) repo. Add new folders for your organization and plugin using [kebab-case](https://developer.mozilla.org/en-US/docs/Glossary/Kebab_case):

    ./src/plugins/org-name/plugin-name

Add a jpeg screenshot of the plugin, and a flac audio file previewing the plugin:

    ./src/plugins/org-name/plugin-name/plugin-name.flac
    ./src/plugins/org-name/plugin-name/plugin-name.jpg

Create a folder with an `index.yaml` file for each version of the plugin, using [Semantic Versioning](https://semver.org):

    ./src/plugins/org-name/plugin-name/1.0.0/index.yaml
    ./src/plugins/org-name/plugin-name/2.0.0/index.yaml

Use an existing package as a starting point, for example [surge-synthesizer/surge](https://github.com/open-audio-stack/open-audio-stack-registry/blob/main/src/plugins/surge-synthesizer/surge/1.3.4/index.yaml):

    name: Surge XT
    author: Surge Synth Team
    description: Hybrid synthesizer featuring many synthesis techniques, a great selection of filters, a flexible modulation engine, a smorgasbord of effects, and modern features like MPE and microtuning.
    license: gpl-3.0
    type: instrument
    tags:
      - Instrument
      - Synth
      - Modulation
    url: https://github.com/surge-synthesizer/surge
    audio: https://open-audio-stack.github.io/open-audio-stack-registry/plugins/surge-synthesizer/surge/surge.flac
    image: https://open-audio-stack.github.io/open-audio-stack-registry/plugins/surge-synthesizer/surge/surge.jpg
    date: '2024-08-11T00:00:00.000Z'
    changes: |
      - Fix a logic error in creating Surge XT folder in new session
    files:
      - systems:
          - type: linux
        architectures:
          - x64
        contains:
          - clap
          - lv2
          - vst3
        type: archive
        size: 97294804
        sha256: dd431b75f5fa197c4bffa6ca27ca46970f0a94c834119bb1db7decdeec4c28db
        url: https://github.com/surge-synthesizer/releases-xt/releases/download/1.3.4/surge-xt-linux-1.3.4-pluginsonly.tar.gz

List every release file in `files`, one entry per file. Write tags in Title Case. The [Registry Specification](https://github.com/open-audio-stack/open-audio-stack-registry/blob/main/specification.md) lists every field and allowed value, and which fields are required.

Validate your package before opening a pull request. The validator downloads each file and checks its `sha256` and `size`:

    npm install
    npm run dev:validate -- src/plugins/org-name/plugin-name/1.0.0/index.yaml

For file downloads, StudioRack prefers `.zip` archives, because they can be extracted automatically and placed into the correct plugin folders without user interaction. Installers (`.pkg`, `.msi`, `.exe`, `.deb`, `.rpm`) are run by StudioRack, which decides less of where files go and may ask for admin permission.

The registry's [README](https://github.com/open-audio-stack/open-audio-stack-registry#contributing-a-package) has the full contribution steps.

[Read the API Reference &gt;](/docs/06-command-line)

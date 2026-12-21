---
title: 'Install packages'
---

StudioRack manages four types of package: `apps`, `plugins`, `presets` and `projects`. Every command starts with the type, followed by the action:

    studiorack <type> <action>

Install the latest version of a plugin using its id (shown on each plugin page):

    studiorack plugins install surge-synthesizer/surge

Install a specific version by adding `@<version>`:

    studiorack plugins install surge-synthesizer/surge@1.3.4

Apps, presets and projects are installed the same way:

    studiorack apps install free-audio/clapinfo
    studiorack presets install jh/floating-rhodes
    studiorack projects install kmt/banwer

StudioRack only installs files which are compatible with your operating system and CPU architecture. If a package has no compatible files you will see `No compatible files found`. To list packages which are not compatible with your machine, use `--incompatible`:

    studiorack plugins list --incompatible

Packages install into folders which can be viewed, or changed, using the config command:

    studiorack config get pluginsDir
    studiorack config set pluginsDir /path/to/plugins

[Search &amp; remove packages &gt;](/docs/03-add-remove-plugins)

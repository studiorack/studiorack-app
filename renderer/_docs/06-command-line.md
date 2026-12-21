---
title: 'Command line'
---

The StudioRack CLI allows you to search, install, and manage apps, plugins, presets and projects.

Commands are grouped by registry type, so every command below can be used with `apps`, `plugins`, `presets` or `projects`:

    studiorack <type> <command>

Every command accepts `-l, --log` to enable logging, and most accept `-j, --json` to output results as json.

Configuration commands:

- [Config get](#config-get)
- [Config set](#config-set)

Package commands:

- [Create](#create)
- [Filter](#filter)
- [Get](#get)
- [Install](#install)
- [List](#list)
- [Open](#open)
- [Reset](#reset)
- [Scan](#scan)
- [Search](#search)
- [Sync](#sync)
- [Uninstall](#uninstall)

Other commands:

- [Help](#help)

## Config get

`studiorack config get <key>` Get a config setting by key. List of keys available:

    appDir: string;
    appsDir: string;
    architecture: Architecture;
    system: SystemType;
    pluginsDir: string;
    presetsDir: string;
    projectsDir: string;
    templatesDir: string;
    registries: ConfigRegistry[];
    version: string;

For example:

    studiorack config get pluginsDir

## Config set

`studiorack config set <key> <val>` Set a config setting by key and value. Uses the same keys as above:

    studiorack config set pluginsDir /path/to/plugins

`architecture` and `system` override the values detected for your machine, which is useful if your music software runs under emulation.

## Create

`studiorack <type> create` creates a new package locally by asking a series of questions:

    studiorack plugins create

## Filter

`studiorack <type> filter <field> <value>` lists packages where a field matches a value:

    studiorack plugins filter tags Reverb
    studiorack plugins filter license gpl-3.0

## Get

`studiorack <type> get <input>` gets package metadata from the registry by id, or by `id@version`:

    $ studiorack plugins get zl-audio/zlcompressor
    ┌───────────────────────┬───────────────┬─────────┬───────────┬────────────┬──────────┬──────────────────────┐
    │ Id                    │ Name          │ Version │ Installed │ Date       │ License  │ Tags                 │
    ├───────────────────────┼───────────────┼─────────┼───────────┼────────────┼──────────┼──────────────────────┤
    │ zl-audio/zlcompressor │ ZL Compressor │ 0.6.1   │ -         │ 2026-09-28 │ agpl-3.0 │ Compressor, Expander │
    └───────────────────────┴───────────────┴─────────┴───────────┴────────────┴──────────┴──────────────────────┘

## Install

`studiorack <type> install <input>` installs a package by id, or by `id@version`:

    studiorack plugins install surge-synthesizer/surge
    studiorack plugins install surge-synthesizer/surge@1.3.4
    studiorack apps install free-audio/clapinfo
    studiorack presets install jh/floating-rhodes
    studiorack projects install kmt/banwer

## List

`studiorack <type> list` lists registry packages which are compatible with your machine:

    studiorack plugins list

Options:

    -i, --installed      Only list installed packages
    -c, --incompatible   List incompatible packages

## Open

`studiorack <type> open <input> [options...]` opens a package. Extra options are passed to the package. For example:

    studiorack projects open kmt/banwer
    studiorack apps open steinberg/validator -- --help

## Reset

`studiorack <type> reset` resets the synced package cache:

    studiorack plugins reset

## Scan

`studiorack <type> scan` scans the packages installed on your machine into the cache:

    studiorack plugins scan

## Search

`studiorack <type> search <query>` searches the registry by query. For example:

    studiorack plugins search delay

## Sync

`studiorack <type> sync` syncs the latest registry packages into the cache:

    studiorack plugins sync

## Uninstall

`studiorack <type> uninstall <input>` uninstalls a package by id, or by `id@version`:

    studiorack plugins uninstall surge-synthesizer/surge

## Help

`studiorack --help` lists the available CLI commands:

    Usage: studiorack [options] [command]

    Options:
      -V, --version   output the version number
      -h, --help      display help for command

    Commands:
      config          View/update configuration
      apps
      plugins
      presets
      projects
      help [command]  display help for command

Use `studiorack <type> --help` to list the commands available for a type, for example `studiorack plugins --help`.

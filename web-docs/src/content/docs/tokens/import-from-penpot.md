---
title: Import tokens from Penpot
description: Bring design tokens, colours and typographies from a Penpot file into your project, review the diff, and write it as one change you can undo.
sidebar:
  order: 2
---

**Import from Penpot** sits next to **Import from Figma** at the top of the **Tokens** tab in the left bar. It reads the design tokens of a Penpot file and writes the ones you choose into your stylesheets.

It works with `design.penpot.app` and with a Penpot you host yourself. Feega reads the file from the computer it runs on, so an instance on your own network works too. You don't need a Feega account.

## Import a file

1. Open the file in Penpot and copy its address.
2. In Feega, open the **Tokens** tab, click **Import from Penpot** and paste the address. Click **Read tokens**.
3. The first time, Feega asks for an access token. In Penpot open **Your account**, then **Integrations**, create a personal access token and paste it.
4. Review the table. Every row that changes something is selected.
5. Click **Apply**.

Everything is written as a single change. **Undo** or the **Changes** list reverts all of it at once.

## Your access token

The token is saved on your computer, in `~/.config/feega/penpot.json`, after Penpot accepts it. There is one per Penpot instance, and it is sent only to that instance. If Penpot refuses it later, Feega deletes it and asks for a new one. To remove it yourself, delete the file.

If you host Penpot, access tokens need the `enable-access-tokens` flag in `PENPOT_FLAGS`.

## What is imported

| Penpot | Project |
| --- | --- |
| Color token, library colour | `--color-*` |
| Font family token | `--font-*` |
| Font size token | `--text-*` |
| Typography token, library typography | `--font-*` and `--text-*` |
| Border radius token | `--radius-*` |
| Spacing token | `--spacing-*` |
| Shadow token | `--shadow-*` |
| Dimension token | Radius, spacing or size, when its name says which |

References such as `{color.brand}` and math such as `{spacing.base} * 2` are worked out, and the result is written. If a token and a library colour have the same name, the token wins.

Everything else is left out, and Feega says how many: gradients, images, other token types, and values it cannot work out. Tokens from a linked shared library are not read: import that library's file too.

A dot in a token name becomes a dash, and a leading group such as `color` or `spacing` is not repeated: `color.primary.500` becomes `--color-primary-500`.

## Themes

In each theme group one theme is the base: the one called `Light`, or else the active one, or else the first. The other themes get a row for each token that differs, written to the block of that mode in your stylesheets, for example `.dark` for a theme called `Dark`. A theme with no matching block is reported and skipped.

Once a file has themes, token sets that no theme uses are not read.

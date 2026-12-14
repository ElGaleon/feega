---
title: Apps behind a login
description: Log in to your app once in the preview and stay logged in.
sidebar:
  order: 4
---

Feega shows your app through a local preview address. Pages behind a login work like in your
browser: log in once, inside the preview.

## Log in once

Use your app's own login form in the preview. The session is kept:

- after a reload or a change to your code;
- in every preview of the same project, and in every project tab of the desktop app;
- in the desktop app, across restarts.

Logging out from inside your app logs every preview out.

## How it works

The preview forwards requests to your dev server and adapts only what a different address would
break:

- session cookies are kept for the preview address, with the same name, path and expiry;
- redirects to your dev server stay in the preview;
- forms posted from the preview pass your framework's same-origin check.

Nothing changes outside local development: only your own dev server's address is adapted.

## Login providers (OAuth)

A login provider refuses to be shown inside the preview. Loading it there leaves the preview blank.
Feega keeps the preview on a sign-in page and opens your app’s own sign-in address in the browser,
so the provider still redirects to the callback your app already allows, such as
`http://localhost:5173/auth/callback`. Nothing is added to the provider.

When that sign-in finishes, Feega reads the new session cookies from the browser and the preview
continues signed in. The editor comes forward. A form that posts to the provider opens the sign-in
page first: choose the provider there once. Feega can read Chrome, Edge, Brave, Firefox, Safari and
the other browsers it already knows. The first time, macOS may ask for the keychain, and Safari may
need Full Disk Access. If those cookies cannot be read, the preview stays on the sign-in page, with
a way back to the app. It does not go blank.

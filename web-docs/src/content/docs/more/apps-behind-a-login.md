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

A login provider refuses to be shown inside the preview. Loading it there leaves the preview blank,
and in VS Code, Cursor and Windsurf the panel can stay blank. Feega keeps the preview where it is
and opens the provider in your browser.

The provider then sends you back to the preview, so the session is there when you return to the app.
Allow that address. The preview port changes every time Feega starts, so one fixed address will not
match. On Supabase, add this to the redirect allow list:

`http://127.0.0.1:*/**`

Keep your app's own callback too, for example `http://localhost:3000/auth/callback`, for sign-in
outside the preview.

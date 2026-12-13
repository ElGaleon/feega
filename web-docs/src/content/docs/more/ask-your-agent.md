---
title: Ask your agent
description: Select an element, ask your coding agent to change it, and review its work in an isolated copy before anything reaches your files.
sidebar:
  order: 8
---

Select an element in the preview and click **Ask agent** in the right bar, next to **Copy for agent**. Feega opens the [agent chat](/more/chat-with-your-agent/) with the element already attached: its file and line, selector, the path from the page down to it, its computed styles and a screenshot of just that element. Type what you want, such as "make it rounder", and send.

The problem cards' **Ask agent to fix** buttons use the same entry. They fill the message box with the problem and the files involved.

It needs a git repository. Without one, Feega says so and the agent works in your files directly, as in any other chat.

## The agent works in a copy

A note above the message box says **The agent edits a copy of your project. Nothing lands until you approve.** Click **Edit directly** to send that message as an ordinary chat message instead.

Each run gets its own git worktree, beside your project in `.feega-worktrees/<id>`, on a branch named `feega/agent-<id>`. It starts from your current [Feega session](/editing/feega-sessions/) checkpoint, so the agent sees the edits you made in Feega. Your working tree, your branch and your index are never touched while the agent works, and several agents can run at once without touching each other.

The agent's file writes go to its copy, including those made through the Feega MCP server. The copy has the files git tracks. Ignored files such as `node_modules` and `.env` are not in it.

## Review before it lands

When the agent finishes, a review card appears in the chat with:

- the agent's reply and its plan;
- every file it added, changed or deleted, with the same diff as in the **Changes** tab.

Your dev server runs from your own folder, so the preview shows the change only after you approve. The card says so.

| Button | What it does |
| --- | --- |
| **Approve** | Applies the diff to your files as one Feega edit. It is a step in **Changes**, marked **by agent**, and you can undo it. |
| **Reject** | Deletes the copy and its branch. Nothing changes in your files. |
| **Ask again** | Sends a follow-up message to the same agent, in the same copy. The card then shows the combined result. |

**Stop and discard** replaces the buttons while the agent is still working.

If you changed one of those files yourself after the run started, Feega lists it and applies nothing. It never merges for you. Reject the run, or ask again.

## In git

An approved run is one commit on the session ref, titled `Feega by agent: <your request>`, with the trailer `Co-authored-by: <agent> (via Feega) <noreply@feega.app>`. [Apply](/editing/feega-sessions/) carries the same trailer into the commit on your branch.

Feega removes the copy and its branch when you approve or reject, and removes any left over by a crash the next time it opens. It never uses `git stash`, `git reset --hard` or `git clean`.

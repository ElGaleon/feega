---
title: Agent team
description: Every agent in .feega/agents knows its teammates and can message them. Replies come back on their own.
sidebar:
  order: 7
---

Each agent in the rail is one markdown file in `.feega/agents/<slug>.md`, with a name, a role and a provider. Agents form a team: each one knows the others, and can send them a message and get an answer, without you relaying it.

It runs on the coding agent and login you already use. Feega adds no model and no billing.

## What an agent knows

When a chat with an agent starts, its role prompt ends with a short **Your team** list: every other agent's name, slug, role and provider, read from `.feega/agents`. Add, rename or remove an agent and the others are told on their next message.

## How they talk

Two tools of the [local Feega MCP](/more/connect-your-agent-via-mcp/) are available to an agent inside its Feega chat:

| Tool | What it does |
| --- | --- |
| `feega_team` | Lists the agents of the project. |
| `feega_message_agent` | Sends a message to one of them, by slug. |

The message goes to the latest chat of that agent in this project, or starts one in the background. It is prefixed with who sent it, for example `From UI Polisher: …`, and the agent works on it as a normal turn.

- With `wait`, the tool returns the agent's reply.
- Without it, the tool returns at once and the reply arrives later in the sender's chat as `Reply from Copy Editor: …`, which starts a new turn there.

The agent you message can answer, or message others the same way.

## What you see

In each chat, a message from another agent is drawn apart from yours, with the sender's avatar and **From UI Polisher**, or **Reply from UI Polisher**.

An agent that is working on a message shows the same busy dot in the rail as any working agent. If you are not looking at that chat, nothing else happens: no notification for a finished turn. A request for permission still notifies you.

## Limits

Agents run on your own subscription, so a conversation is bounded:

| Limit | Value |
| --- | --- |
| Depth: agents in one chain, counted from your message | 4 messages deep |
| Messages between agents for one message of yours | 8 |
| Messaging yourself | Refused |
| Messaging an agent already in the chain (A to B to A) | Refused, with the reason sent to the sender |
| Waiting for an agent that is waiting for you | Refused |

A refused message comes back to the sender as an error, so it can answer with what it has.

**Stop** in any chat of the chain stops all of it: every working agent is cancelled and no further message is delivered. A new message from you starts a fresh count.

Agent messages only work in chats opened from Feega. An agent started from a terminal has the tools but no chat to send from, and says so.

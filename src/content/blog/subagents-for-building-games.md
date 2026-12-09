---
title: 'Subagents for building and designing games'
description:
  'Using a coordinating agent and specialist subagents to build and ship two
  online multiplayer board games.'
pubDate: 'Dec 09 2026'
tags: ['agents', 'claude-code', 'game-dev', 'retrospective']
heroImage: '../../assets/subagents-short-fuse.png'
heroImageAlt:
  "Short Fuse mid-game: the turn banner and detonator, the AI partner's wire
  racks with several wires revealed, and the number track with 3, 7 and 11
  checked off."
---

## Context

I wanted to be able to play board games online with my sister, who lives across
the country, but no digital versions of the games we wanted to play existed. So
I built two of them:

- **Short Fuse**, a cooperative game where the team works out which numbered
  wires to cut before the bomb explodes.
- **Hidden Five**, a deduction game where each player races to work out their
  own five hidden tiles.

## What I built

For each game, I passed in a PDF of the rules and defined _done_ as:

- passing tests for each component of the game, and
- being able to play through an entire game successfully.

I also wanted each game to support playing against the computer, in case a
player didn't have a friend available.

I started with a two-player version of each game and expanded to the full player
counts only once the basics worked correctly. After that, most iterations were
UI changes to make it clearer to players:

- whose turn it was,
- which game items had changed since their last turn, and
- how to connect, through simpler lobby settings.

## How the agents worked

I prompted Claude to use a coordinating agent along with three subagents, each
with its own job:

- an **engineer** to build the core system components,
- a **UI developer** to improve the game's visuals, and
- a **rule checker** to make sure the game followed every rule.

Before any code was written, I switched to plan mode so the agent would ask
clarifying questions and show me an outline of its plan first.

### How the work was split

Here's what each subagent delivered for Short Fuse, the second game:

- **Engineer.** A pure game engine that's reproducible from a seed: the same
  seed always produces the same game. Peer-to-peer online play, the same
  approach as Hidden Five, with free-text chat. And an AI teammate that sees
  only what a real player in its seat would see. Across 200 AI-only games per
  difficulty, AI teams won 99.5% of games on Training and about 90% on Standard,
  Tricky and Hard.
- **Rule checker.** A rules document written in our own words, with none of the
  original game's names or text, which the tests check the game against. It
  found no engine bugs. It did flag three places where the rulebook leaves room
  for interpretation, though none of them changes who wins or loses.
- **UI developer.** A dark "defusal console" look of our own. Yellow and red
  wires also carry a symbol, so colorblind players can tell them apart, and the
  layout works at phone width.

### When one subagent caught another's bug

Each subagent owned its own files, and the coordinator kept to those boundaries.
Near the end of the build, the UI developer found a line in the engineer's
networking code (`src/net/protocol.ts:139`) that broke the production build, so
the real app couldn't load. All the tests could pass and the deployed game would
still have been broken.

The coordinator checked the problem itself, then routed the fix to the subagent
that owned the file instead of patching it directly:

> Confirmed: the production build fails on that line. The engineer owns that
> file and is still working, so I'm sending the fix to them rather than editing
> it myself.

Once the engineer reported back, the coordinator ran every test suite, the
production build, and the end-to-end games: against the AI, a forced loss, and
an online host plus guest. Only then did it play a game itself in the browser.

By the second game, I also had the agent push updates to GitHub automatically
and set the GitHub Pages source to GitHub Actions, so every change deployed
without extra steps.

## Results

Both games are available to play online:
[Short Fuse](https://chrispmaag.github.io/short-fuse/) and
[Hidden Five](https://chrispmaag.github.io/hidden-five/).

![Hidden Five deduction grid: a five-slot answer row above a grid of numbered tiles in five colors, with tiles already seen crossed out.](../../assets/subagents-hidden-five-deduction.jpg)
_Hidden Five's deduction grid tracks which tiles each of your five could still
be._

### Tests

Together the two games have over 1,000 tests. Everything passes, except one
Hidden Five browser test that's switched off by default.

| Suite                        | Short Fuse | Hidden Five |
| ---------------------------- | ---------: | ----------: |
| Rules conformance            |        348 |         179 |
| UI                           |        138 |         103 |
| Engine and AI                |        115 |          75 |
| Online play                  |         39 |          28 |
| Full games in a real browser |         10 |           9 |
| **Total**                    |    **650** |     **394** |

- **Rules conformance** covers every rule in the rules document, from setup to
  winning and elimination.
- **UI** covers the lobby, waiting room, game table, highlights and the end
  screen. In Hidden Five it also covers the auto-filled deduction notes.
- **Engine and AI** covers the game logic, what each player is allowed to see,
  and the computer opponents. Hidden Five's includes a solver behind its Easy
  and Hard AI.
- **Online play** covers hosting a table, joining it, taking seats, rejoining,
  and the full-table message.

The rules suite is the largest in both games, because it tests each rule on its
own. In Short Fuse, those tests run against tables of 2–5 players set up by
hand, and they include the full matrix of Dual Scanner and detector outcomes.

In Short Fuse, each suite was owned by the subagent responsible for that area:
the rule checker wrote the rules tests, the UI developer the UI tests, and the
engineer the engine, AI and networking tests. The coordinator owned the
end-to-end games.

The counts understate the coverage. Some Short Fuse engine tests play about 200
AI-only games per difficulty at each table size, but each batch counts as a
single test.

Each end-to-end test plays a whole game in a real browser by clicking the real
buttons. For Short Fuse, those are:

- full games against AI teammates at 2, 3, 4 and 5 players;
- a two-player online game between a host and one friend;
- an online game with three humans and one AI seat;
- a deliberate loss on the detonator;
- choosing which wire to reveal;
- the equipment row and the last-turn outline.

Each game took under two hours from rules PDF to deployed site, with about three
rounds of playtesting and fixes. Most of that time was the agents working; mine
went into planning, playtesting, and deciding what to change next.

## What I learned

**Start small, then scale.** Starting with two players kept the test suite small
and fast, so I could change things quickly. Once I expanded to full player
counts, the number of tests grew quickly and every deploy check got slower.
Getting the concept right first meant most of the fast iteration had already
happened by then.

**Clear ownership made handoffs safe.** Giving each subagent its own files did
more than divide the work. When the UI developer found the line that broke the
build in the engineer's networking code, the coordinator didn't patch it
directly. The engineer was still working on that file, so a direct edit risked
two agents changing the same code at once. Sending the fix to the owner kept the
engineer responsible for its own code and avoided that conflict.

**My job shifted from writing code to planning and review.** My time went into
the parts the agents couldn't do for me: defining _done_ before any code was
written, answering the clarifying questions in plan mode, and playtesting each
round to decide what to change next. The tests could tell me whether the game
followed the rules. Only playing it could tell me whether it was clear and fun.

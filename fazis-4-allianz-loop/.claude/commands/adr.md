---
description: ADR keresése vagy írása az index alapján
argument-hint: "[a döntés egy mondatban]"
allowed-tools: Read, Write, Agent, Bash(git:*)
---

Használd az adr-trigger skillt.

Döntés vagy keresés: $ARGUMENTS

Ha az argumentum üres, nézd meg, született-e architekturális döntés a beszélgetésben. Kereséskor az `adr-iro` subagent az első lépésben a `fazis-4-allianz-loop/docs/adr/INDEX.md` fájlt olvassa. Az ADR fájlt a subagent írja.

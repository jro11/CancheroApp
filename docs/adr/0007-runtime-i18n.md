# ADR 0007. Languages change at runtime

Status: accepted · 2026-12-22

## Context

The interface is in Spanish with a toggle to English on every page, in the middle of any step.

## Decision

Transloco, with one file per feature and language. The language is not part of the URL.

## Alternatives

Angular's own i18n: smaller and faster, but it builds one application per language, so changing means reloading and losing what was typed.

## Consequences

Translation files are downloaded when needed. CI checks that both languages have the same keys. If search engines ever matter in English, the language will have to go into the URL.

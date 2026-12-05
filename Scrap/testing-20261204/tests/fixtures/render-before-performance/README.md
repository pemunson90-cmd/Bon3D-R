# Render reference before performance integration

`batch.ts` and `effects.ts` preserve the production algorithms from world commit `07f9a86`,
before adopting performance candidate `509d943`. Only import paths were adjusted. They are test
references, never imported by the game. The differential check feeds the current authored level
and identical bursts to both versions, so future level edits do not require blessing new image hashes.

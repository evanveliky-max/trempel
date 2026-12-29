import type { Reaction } from './types';

export function toggleReaction(all: Record<string, Reaction>, outfitId: string, reaction: Reaction): Record<string, Reaction> {
  const { [outfitId]: current, ...rest } = all;
  return current === reaction ? rest : { ...rest, [outfitId]: reaction };
}

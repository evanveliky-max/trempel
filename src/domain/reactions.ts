import type { Reaction } from './types';

export function toggleReaction(all: Record<string, Reaction>, outfitId: string, reaction: Reaction): Record<string, Reaction> {
  const { [outfitId]: current, ...rest } = all;
  return current === reaction ? rest : { ...rest, [outfitId]: reaction };
}

/** The newest last: a new like goes to the end. */
export const likedIds = (all: Record<string, Reaction>): string[] => Object.keys(all).filter((id) => all[id] === 'like');

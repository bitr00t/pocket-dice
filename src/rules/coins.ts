import { HEADS, TAILS } from '../dice/kinds';
import { rollDie, type RollDie, type RolledDie } from '../dice/roll';
import type { Outcome } from './outcome';

export const MAX_COINS = 30;

export function evaluateCoins(coins: readonly RolledDie[]): Outcome {
  const heads = coins.filter((coin) => coin.value === HEADS).length;
  if (coins.length === 1) return { verdict: heads === 1 ? 'Heads' : 'Tails', details: [] };
  return {
    total: String(heads),
    verdict: 'heads',
    details: [{ label: 'Tails', value: String(coins.length - heads) }],
  };
}

/** Coin flips in Magic, where a player calls a side and wins or loses each flip. */
export interface MagicFlips {
  count: number;
  untilLoss: boolean;
  call: 'heads' | 'tails';
  /** Krark's Thumb: flip two coins for each flip and ignore one of them. */
  thumb: 'off' | 'wins' | 'losses';
}

const coinsPerFlip = (flips: MagicFlips) => (flips.thumb === 'off' ? 1 : 2);
export const waitingCoins = (flips: MagicFlips): number =>
  (flips.untilLoss ? 1 : flips.count) * coinsPerFlip(flips);

/** The ignored coin is chosen pair by pair, as the card's rulings demand. */
function keptCoin(pair: readonly RolledDie[], flips: MagicFlips): { index: number; won: boolean } {
  const winning = flips.call === 'heads' ? HEADS : TAILS;
  const wins = pair.map((coin) => coin.value === winning);
  const index = Math.max(0, wins.indexOf(flips.thumb !== 'losses'));
  return { index, won: wins[index]! };
}

export function flipMagic(flips: MagicFlips, roll: RollDie = rollDie): RolledDie[] {
  const coins: RolledDie[] = [];
  for (let i = 0; i < (flips.untilLoss ? MAX_COINS : flips.count); i++) {
    const pair = Array.from({ length: coinsPerFlip(flips) }, () => roll('coin'));
    coins.push(...pair);
    if (flips.untilLoss && !keptCoin(pair, flips).won) break;
  }
  return coins;
}

export function evaluateMagic(coins: readonly RolledDie[], flips: MagicFlips): Outcome {
  const size = coinsPerFlip(flips);
  const kept: RolledDie[] = [];
  const dimmed = new Set<number>();
  let won = 0;
  for (let start = 0; start < coins.length; start += size) {
    const pair = coins.slice(start, start + size);
    const choice = keptCoin(pair, flips);
    kept.push(pair[choice.index]!);
    if (choice.won) won++;
    for (const i of pair.keys()) if (i !== choice.index) dimmed.add(start + i);
  }

  const lost = kept.length - won;
  const heads = kept.filter((coin) => coin.value === HEADS).length;
  if (flips.untilLoss) {
    const verdict = lost > 0 ? 'won before the loss' : 'won, no loss yet';
    return { total: String(won), verdict, details: [], dimmed };
  }
  if (kept.length === 1) {
    return {
      verdict: won === 1 ? 'Won' : 'Lost',
      details: [{ label: heads === 1 ? 'Heads' : 'Tails' }],
      dimmed,
    };
  }
  return {
    total: String(won),
    verdict: 'won',
    details: [
      { label: 'Lost', value: String(lost) },
      { label: 'Heads', value: String(heads) },
      { label: 'Tails', value: String(kept.length - heads) },
    ],
    dimmed,
  };
}

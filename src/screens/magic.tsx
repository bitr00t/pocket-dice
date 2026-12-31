import { Choice, NumberField, Toggle, type Option } from '../components/fields';
import type { DieId } from '../dice/kinds';
import {
  evaluateMagic,
  flipMagic,
  MAX_COINS,
  waitingCoins,
  type MagicFlips,
} from '../rules/coins';
import { bool, integer, oneOf, useStored } from '../useStored';
import { RollScreen } from './RollScreen';

const CALLS: Option<MagicFlips['call']>[] = [
  { id: 'heads', name: 'Heads' },
  { id: 'tails', name: 'Tails' },
];
const THUMB: Option<MagicFlips['thumb']>[] = [
  { id: 'off', name: 'Off' },
  { id: 'wins', name: 'Wins' },
  { id: 'losses', name: 'Losses' },
];

export function MagicCoinScreen() {
  const [count, setCount] = useStored('magic-coins', 1, integer(1, MAX_COINS));
  const [untilLoss, setUntilLoss] = useStored('magic-until-loss', false, bool);
  const [call, setCall] = useStored<MagicFlips['call']>('magic-call', 'heads', oneOf(['heads', 'tails']));
  const [thumb, setThumb] = useStored<MagicFlips['thumb']>(
    'magic-thumb',
    'off',
    oneOf(['off', 'wins', 'losses']),
  );
  const flips: MagicFlips = { count, untilLoss, call, thumb };
  return (
    <RollScreen
      waiting={Array.from({ length: waitingCoins(flips) }, (): DieId => 'coin')}
      setup={JSON.stringify(flips)}
      roll={() => flipMagic(flips)}
      evaluate={(coins) => evaluateMagic(coins, flips)}
      action="Flip"
    >
      <div className="fields two">
        <NumberField
          label="Flips"
          value={count}
          min={1}
          max={MAX_COINS}
          disabled={untilLoss}
          onChange={setCount}
        />
        <Toggle label="Keep flipping" name="Until I lose" checked={untilLoss} onChange={setUntilLoss} />
        <Choice label="You call" name="magic-call" options={CALLS} value={call} onChange={setCall} />
        <Choice
          label="Krark’s Thumb keeps"
          name="magic-thumb"
          options={THUMB}
          value={thumb}
          onChange={setThumb}
        />
      </div>
    </RollScreen>
  );
}

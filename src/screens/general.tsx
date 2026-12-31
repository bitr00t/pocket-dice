import { NumberField } from '../components/fields';
import { Tray } from '../components/Tray';
import type { DieId } from '../dice/kinds';
import { evaluateCoins, MAX_COINS } from '../rules/coins';
import { changePool, diceOf, EMPTY_POOL, evaluatePool, parsePool, poolSize } from '../rules/pool';
import { integer, useStored } from '../useStored';
import { RollScreen } from './RollScreen';

const MAX_BONUS = 99;

export function DiceScreen() {
  const [pool, setPool] = useStored('pool', { ...EMPTY_POOL, d20: 1 }, parsePool);
  const [bonus, setBonus] = useStored('bonus', 0, integer(-MAX_BONUS, MAX_BONUS));
  const clear = () => {
    setPool(EMPTY_POOL);
    setBonus(0);
  };
  return (
    <RollScreen
      waiting={diceOf(pool)}
      evaluate={(dice) => evaluatePool(dice, bonus)}
      aside={
        <button
          type="button"
          className="clear"
          disabled={poolSize(pool) === 0 && bonus === 0}
          onClick={clear}
        >
          Clear
        </button>
      }
    >
      <Tray
        pool={pool}
        onChange={(id, delta) => setPool((current) => changePool(current, id, delta))}
        bonus={bonus}
        onBonus={(next) => setBonus(Math.min(MAX_BONUS, Math.max(-MAX_BONUS, next)))}
      />
    </RollScreen>
  );
}

export function CoinScreen() {
  const [count, setCount] = useStored('coins', 1, integer(1, MAX_COINS));
  return (
    <RollScreen
      waiting={Array.from({ length: count }, (): DieId => 'coin')}
      evaluate={evaluateCoins}
      action="Flip"
    >
      <div className="fields">
        <NumberField label="Coins" value={count} min={1} max={MAX_COINS} onChange={setCount} />
      </div>
    </RollScreen>
  );
}

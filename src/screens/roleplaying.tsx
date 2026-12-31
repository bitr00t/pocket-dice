import { Choice, NumberField, Toggle, type Option } from '../components/fields';
import type { DieId } from '../dice/kinds';
import { cthulhuDice, evaluateCthulhu } from '../rules/cthulhu';
import { dndDice, evaluateDnd, type DndRoll } from '../rules/dnd';
import { evaluateDsa } from '../rules/dsa';
import { evaluateShadowrun, MAX_POOL, rollShadowrun } from '../rules/shadowrun';
import { bool, integer, oneOf, useStored } from '../useStored';
import { RollScreen } from './RollScreen';

const DND_ROLLS: Option<DndRoll>[] = [
  { id: 'normal', name: 'Normal', hint: 'd20' },
  { id: 'advantage', name: 'Advantage', hint: '2d20, highest' },
  { id: 'disadvantage', name: 'Disadvantage', hint: '2d20, lowest' },
  { id: 'ability', name: 'Ability score', hint: '4d6, drop lowest' },
];

export function DndScreen() {
  const [roll, setRoll] = useStored<DndRoll>(
    'dnd-roll',
    'normal',
    oneOf(DND_ROLLS.map(({ id }) => id)),
  );
  const [modifier, setModifier] = useStored('dnd-modifier', 0, integer(-30, 30));
  return (
    <RollScreen
      waiting={dndDice(roll)}
      setup={roll}
      evaluate={(dice) => evaluateDnd(dice, roll, modifier)}
    >
      <div className="fields">
        <Choice
          label="Kind of roll"
          name="dnd-roll"
          options={DND_ROLLS}
          value={roll}
          onChange={setRoll}
          columns={2}
          className="tall"
        />
        <NumberField
          label="Modifier"
          value={modifier}
          min={-30}
          max={30}
          sign
          disabled={roll === 'ability'}
          onChange={setModifier}
        />
      </div>
    </RollScreen>
  );
}

export function ShadowrunScreen() {
  const [pool, setPool] = useStored('shadowrun-pool', 8, integer(1, MAX_POOL));
  const [ruleOfSix, setRuleOfSix] = useStored('shadowrun-six', false, bool);
  return (
    <RollScreen
      waiting={Array.from({ length: pool }, (): DieId => 'd6')}
      setup={`${pool} ${ruleOfSix}`}
      roll={() => rollShadowrun(pool, ruleOfSix)}
      evaluate={(dice) => evaluateShadowrun(dice, pool)}
    >
      <div className="fields two">
        <NumberField label="Dice pool" value={pool} min={1} max={MAX_POOL} onChange={setPool} />
        <Toggle label="Edge" name="Rule of Six" checked={ruleOfSix} onChange={setRuleOfSix} />
      </div>
    </RollScreen>
  );
}

const attribute = integer(1, 30);

export function DsaScreen() {
  const [first, setFirst] = useStored('dsa-1', 12, attribute);
  const [second, setSecond] = useStored('dsa-2', 12, attribute);
  const [third, setThird] = useStored('dsa-3', 12, attribute);
  const [skill, setSkill] = useStored('dsa-skill', 5, integer(0, 30));
  const [modifier, setModifier] = useStored('dsa-modifier', 0, integer(-20, 20));
  return (
    <RollScreen
      waiting={['d20', 'd20', 'd20']}
      evaluate={(dice) =>
        evaluateDsa(dice, { attributes: [first, second, third], skill, modifier })
      }
    >
      <div className="fields dsa">
        <NumberField label="Attribute 1" value={first} min={1} max={30} onChange={setFirst} />
        <NumberField label="Attribute 2" value={second} min={1} max={30} onChange={setSecond} />
        <NumberField label="Attribute 3" value={third} min={1} max={30} onChange={setThird} />
        <NumberField label="Skill" value={skill} min={0} max={30} onChange={setSkill} />
        <NumberField
          label="Modifier"
          value={modifier}
          min={-20}
          max={20}
          sign
          onChange={setModifier}
        />
      </div>
    </RollScreen>
  );
}

const EXTRA_DICE: Option<number>[] = [
  { id: -2, name: '−2' },
  { id: -1, name: '−1' },
  { id: 0, name: '0' },
  { id: 1, name: '+1' },
  { id: 2, name: '+2' },
];

export function CthulhuScreen() {
  const [skill, setSkill] = useStored('cthulhu-skill', 50, integer(1, 200));
  const [extra, setExtra] = useStored('cthulhu-extra', 0, oneOf(EXTRA_DICE.map(({ id }) => id)));
  return (
    <RollScreen
      waiting={cthulhuDice(extra)}
      setup={String(extra)}
      evaluate={(dice) => evaluateCthulhu(dice, skill, extra)}
    >
      <div className="fields cthulhu">
        <NumberField label="Skill" value={skill} min={1} max={200} onChange={setSkill} />
        <Choice
          label="Penalty or bonus dice"
          name="cthulhu-extra"
          options={EXTRA_DICE}
          value={extra}
          onChange={setExtra}
        />
      </div>
    </RollScreen>
  );
}

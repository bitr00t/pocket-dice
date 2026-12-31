import type { ReactNode } from 'react';
import { Notes } from './components/Notes';
import { newCounter } from './rules/counter';
import { CounterScreen } from './screens/CounterScreen';
import { CoinScreen, DiceScreen } from './screens/general';
import { MagicCoinScreen } from './screens/magic';
import { CthulhuScreen, DndScreen, DsaScreen, ShadowrunScreen } from './screens/roleplaying';
import { oneOf, useStored } from './useStored';
import { useTheme, type Theme } from './useTheme';

interface View {
  name: string;
  screen: ReactNode;
}
interface Game {
  id: string;
  name: string;
  /** Games with several views get a second row of tabs. */
  views: View[];
}

const only = (screen: ReactNode): View[] => [{ name: '', screen }];

const GAMES: Game[] = [
  {
    id: 'general',
    name: 'General',
    views: [
      { name: 'Dice', screen: <DiceScreen /> },
      { name: 'Coins', screen: <CoinScreen /> },
      {
        name: 'Score',
        screen: (
          <CounterScreen
            key="score"
            storageKey="score"
            unit="points"
            initial={newCounter(4, 0)}
            starts={[0]}
            faceToFace={false}
          />
        ),
      },
    ],
  },
  { id: 'dnd', name: 'D&D', views: only(<DndScreen />) },
  { id: 'shadowrun', name: 'Shadowrun', views: only(<ShadowrunScreen />) },
  { id: 'dsa', name: 'DSA', views: only(<DsaScreen />) },
  { id: 'cthulhu', name: 'Cthulhu', views: only(<CthulhuScreen />) },
  {
    id: 'magic',
    name: 'Magic',
    views: [
      {
        name: 'Life',
        screen: (
          <CounterScreen
            key="life"
            storageKey="life"
            unit="life"
            initial={newCounter(2, 20)}
            starts={[20, 30, 40]}
            faceToFace
          />
        ),
      },
      { name: 'Coins', screen: <MagicCoinScreen /> },
    ],
  },
];

const THEMES: { id: Theme; name: string }[] = [
  { id: 'light', name: 'Light' },
  { id: 'dark', name: 'Dark' },
];

export function App() {
  const [gameId, setGameId] = useStored('game', 'general', oneOf(GAMES.map(({ id }) => id)));
  const game = GAMES.find(({ id }) => id === gameId)!;
  return (
    <main>
      <header>
        <div className="title">
          <h1>Pocket Dice</h1>
          <Notes key={game.id} gameId={game.id} gameName={game.name} />
          <ThemeSwitch />
        </div>
        <nav aria-label="Games">
          {GAMES.map(({ id, name }) => (
            <button
              key={id}
              type="button"
              aria-current={id === gameId ? 'page' : undefined}
              onClick={(event) => {
                setGameId(id);
                event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center' });
              }}
            >
              {name}
            </button>
          ))}
        </nav>
      </header>
      <GameView key={game.id} game={game} />
    </main>
  );
}

function GameView({ game }: { game: Game }) {
  const names = game.views.map(({ name }) => name);
  const [name, setName] = useStored(`view-${game.id}`, names[0]!, oneOf(names));
  return (
    <>
      {names.length > 1 && (
        <nav className="views" aria-label={`${game.name} views`}>
          {names.map((view) => (
            <button
              key={view}
              type="button"
              aria-current={view === name ? 'page' : undefined}
              onClick={() => setName(view)}
            >
              {view}
            </button>
          ))}
        </nav>
      )}
      {game.views.find((view) => view.name === name)?.screen}
    </>
  );
}

function ThemeSwitch() {
  const [theme, setTheme] = useTheme();
  return (
    <fieldset className="themes">
      <legend>Theme</legend>
      {THEMES.map(({ id, name }) => (
        <label key={id}>
          <input type="radio" name="theme" checked={theme === id} onChange={() => setTheme(id)} />
          <span>{name}</span>
        </label>
      ))}
    </fieldset>
  );
}

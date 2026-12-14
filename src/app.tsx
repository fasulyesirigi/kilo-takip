import { useEffect, useState } from 'preact/hooks';
import { getProfile, useLive } from './db';
import { Today } from './screens/Today';
import { AddFood } from './screens/AddFood';
import { Progress } from './screens/Progress';
import { Settings } from './screens/Settings';
import { Setup } from './screens/Setup';
import { Meds } from './screens/Meds';
import { Health } from './screens/Health';
import { readRoute } from './lib/router';
import { Program } from './screens/Program';
import { Exercise } from './screens/Exercise';
import { Report } from './screens/Report';
import { usePushSync } from './components/PushCard';
import { PersonPick } from './components/PersonPick';
import { db } from './db';

const TABS = [
  { path: '/', label: 'Bugün', icon: '◉' },
  { path: '/ekle', label: 'Yemek', icon: '+' },
  { path: '/ilaclar', label: 'İlaç', icon: '℞' },
  { path: '/ilerleme', label: 'İlerleme', icon: '↘' },
  { path: '/saglik', label: 'Sağlık', icon: '♥' },
  { path: '/ayarlar', label: 'Ayarlar', icon: '⚙' },
];

export function App() {
  const [route, setRoute] = useState(readRoute);
  const profile = useLive(getProfile);
  usePushSync();

  useEffect(() => {
    const onHash = () => {
      setRoute(readRoute());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  if (profile === undefined) return <div class="loading">Yükleniyor…</div>;
  if (profile === null) return <Setup />;
  if (!profile.person) {
    return (
      <main class="screen setup">
        <h1>Kilo Takip</h1>
        <PersonPick onPick={(person) => db.profile.update(1, { person })} />
      </main>
    );
  }

  let screen;
  switch (route.path) {
    case '/ekle':
      screen = <AddFood profile={profile} params={route.params} />;
      break;
    case '/ilaclar':
      screen = <Meds profile={profile} />;
      break;
    case '/program':
      screen = <Program profile={profile} />;
      break;
    case '/spor':
      screen = <Exercise profile={profile} params={route.params} />;
      break;
    case '/saglik':
      screen = <Health profile={profile} />;
      break;
    case '/rapor':
      screen = <Report profile={profile} />;
      break;
    case '/ilerleme':
      screen = <Progress profile={profile} />;
      break;
    case '/ayarlar':
      screen = <Settings profile={profile} />;
      break;
    default:
      screen = <Today profile={profile} params={route.params} />;
  }

  return (
    <>
      <main class="screen">{screen}</main>
      <nav class="tabbar">
        {TABS.map((t) => (
          <a key={t.path} href={`#${t.path}`} class={route.path === t.path ? 'active' : ''}>
            <span class="tab-icon">{t.icon}</span>
            <span>{t.label}</span>
          </a>
        ))}
      </nav>
    </>
  );
}

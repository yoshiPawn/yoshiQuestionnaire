import Layout from './components/Layout.jsx';
import { useHashRoute } from './hooks/useHashRoute.js';
import { useResponses } from './hooks/useResponses.js';
import { isConfigured, isDemoMode } from './lib/supabase.js';
import CalendarScreen from './screens/CalendarScreen.jsx';
import Candidates from './screens/Candidates.jsx';
import Confirm from './screens/Confirm.jsx';
import Done from './screens/Done.jsx';
import Edit from './screens/Edit.jsx';
import ModeSelect from './screens/ModeSelect.jsx';
import Overview from './screens/Overview.jsx';
import Results from './screens/Results.jsx';

export default function App() {
  const { path, params } = useHashRoute();

  if (!isConfigured && !isDemoMode) return <SetupRequired />;

  let screen;
  switch (path) {
    case '/mode':
      screen = <ModeSelect />;
      break;
    case '/calendar':
      screen = <CalendarScreen />;
      break;
    case '/confirm':
      screen = <Confirm />;
      break;
    case '/done':
      screen = <Done />;
      break;
    case '/edit':
      screen = <Edit params={params} />;
      break;
    case '/results':
      screen = <ResultsRoute Component={Results} />;
      break;
    case '/candidates':
      screen = <ResultsRoute Component={Candidates} />;
      break;
    default:
      screen = <Overview />;
  }
  return (
    <Layout path={path}>
      <div className="screen" key={path}>
        {screen}
      </div>
    </Layout>
  );
}

function ResultsRoute({ Component }) {
  const data = useResponses();
  return <Component data={data} />;
}

function SetupRequired() {
  return (
    <div className="setup">
      <h1>セットアップが必要です</h1>
      <p>
        Supabase の接続情報が設定されていません。<code>.env.example</code> をコピーして <code>.env</code> を作成し、
        <code>VITE_SUPABASE_URL</code> と <code>VITE_SUPABASE_ANON_KEY</code> を設定してから再起動してください。
      </p>
      <p>詳しくは README.md の「セットアップ」を参照してください。</p>
    </div>
  );
}

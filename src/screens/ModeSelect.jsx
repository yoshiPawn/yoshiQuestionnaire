import { useEffect } from 'react';
import { MODE } from '../config/camp.js';
import { navigate } from '../hooks/useHashRoute.js';
import { useDraft } from '../state/DraftContext.jsx';
import StepIndicator from '../components/StepIndicator.jsx';

const OPTIONS = [
  {
    mode: MODE.AVAILABLE,
    key: 'A',
    title: '行ける日を選ぶ',
    icon: '⛄',
    lead: '行ける日程が決まっている人向け',
    body: '開始日を1日タップすると、その日から3日間（二泊三日）がまとめて選ばれます。',
  },
  {
    mode: MODE.UNAVAILABLE,
    key: 'B',
    title: '行けない日を選ぶ',
    icon: '❄️',
    lead: 'だいたい空いている人向け',
    body: '行けない日を何日でもタップ。それ以外の日はすべて「行ける日」として集計されます。',
  },
];

/** ③ 回答モード選択 */
export default function ModeSelect() {
  const { draft, update } = useDraft();

  useEffect(() => {
    if (!draft.name) navigate('/', { replace: true });
  }, [draft.name]);

  const choose = (mode) => {
    update({ mode });
    navigate('/calendar');
  };

  return (
    <section className="section narrow">
      <StepIndicator current={2} editing={!!draft.editId} />
      <p className="greeting">
        <strong>{draft.name}</strong> さん、回答方法を選んでください
      </p>
      <div className="mode-options">
        {OPTIONS.map((o) => (
          <button
            key={o.mode}
            type="button"
            className={`mode-card ${draft.mode === o.mode ? 'is-current' : ''}`}
            onClick={() => choose(o.mode)}
          >
            <span className="mode-card__icon" aria-hidden="true">
              {o.icon}
            </span>
            <span className="mode-card__text">
              <span className="mode-card__key">モード{o.key}</span>
              <span className="mode-card__title">{o.title}</span>
              <span className="mode-card__lead">{o.lead}</span>
              <span className="mode-card__body">{o.body}</span>
            </span>
            {draft.mode === o.mode && <span className="mode-card__current">現在の選択</span>}
            <span className="mode-card__arrow" aria-hidden="true">
              ›
            </span>
          </button>
        ))}
      </div>
      <div className="notice notice--warn">
        <strong>迷ったら</strong>：少しでも行けない可能性がある日がある場合は「行けない日を選ぶ」で登録してください。
      </div>
      <div className="nav-row">
        <a className="btn btn--ghost" href={draft.editId ? `#/edit/${draft.editId}` : '#/'}>
          ‹ 戻る
        </a>
      </div>
    </section>
  );
}

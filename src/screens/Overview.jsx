import { useEffect, useState } from 'react';
import { CAMP, NAME_MAX_LENGTH } from '../config/camp.js';
import { navigate } from '../hooks/useHashRoute.js';
import { fetchResponses, getResponse } from '../lib/api.js';
import { clearMyId, loadMyId } from '../lib/deviceMemory.js';
import { messageFor } from '../lib/errors.js';
import { cleanName, findByName } from '../lib/names.js';
import { useDraft } from '../state/DraftContext.jsx';
import StepIndicator from '../components/StepIndicator.jsx';

/** ① 確定事項・概要 ＋ ② 名前入力 */
export default function Overview() {
  return (
    <>
      <Hero />
      <CampFacts />
      <AnswerEntry />
    </>
  );
}

function Hero() {
  return (
    <section className="hero">
      <div className="hero__snow" aria-hidden="true">
        {Array.from({ length: 14 }, (_, i) => (
          <span key={i} style={{ '--i': i }} />
        ))}
      </div>
      <h1 className="hero__heading">
        <span className="hero__eyebrow">{CAMP.eventLabel}</span>
        <span className="hero__title">{CAMP.heroTitle}</span>
      </h1>
      <p className="hero__subtitle">{CAMP.subtitle}</p>
      <Mountains />
    </section>
  );
}

function Mountains() {
  return (
    <svg className="hero__mountains" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 60 L0 42 L55 18 L95 36 L150 8 L210 40 L260 22 L310 38 L360 14 L400 34 L400 60 Z" fill="currentColor" opacity=".18" />
      <path d="M0 60 L0 50 L70 30 L120 48 L185 26 L250 50 L320 32 L400 48 L400 60 Z" fill="currentColor" opacity=".3" />
    </svg>
  );
}

export function CampFacts() {
  return (
    <section className="section" aria-labelledby="facts-title">
      <h2 id="facts-title" className="section__title">
        <span className="section__badge">確定</span>決まっていること
      </h2>

      <div className="facts">
        <Fact icon="📍" label="場所" value={CAMP.place} />
        <Fact icon="🗓️" label="日数" value={CAMP.days} />
        <Fact icon="💴" label="予算" value={CAMP.budget} />
      </div>

      <h3 className="subhead">活動内容</h3>
      <div className="activities">
        <div className="onsen-card">
          <div className="onsen-card__steam" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <span className="onsen-card__tag">全員参加</span>
          <div className="onsen-card__body">
            <span className="onsen-card__icon" aria-hidden="true">
              {CAMP.allActivities[0].icon}
            </span>
            <div>
              <p className="onsen-card__name">{CAMP.allActivities[0].label}</p>
              <p className="onsen-card__note">参加者全員で入ります</p>
            </div>
          </div>
        </div>

        <div className="optional-card">
          <div className="optional-card__head">
            <span className="optional-card__tag">その他のアクティビティ</span>
            <span className="optional-card__hint">気になるものに参加してみてね！</span>
          </div>
          <ul className="chips">
            {CAMP.optionalActivities.map((a) => (
              <li key={a.id} className="chip">
                <span className="chip__icon" aria-hidden="true">
                  {a.icon}
                </span>
                {a.label}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Fact({ icon, label, value }) {
  return (
    <div className="fact">
      <span className="fact__icon" aria-hidden="true">
        {icon}
      </span>
      <div>
        <p className="fact__label">{label}</p>
        <p className="fact__value">{value}</p>
      </div>
    </div>
  );
}

function AnswerEntry() {
  const myId = loadMyId();
  const [mine, setMine] = useState(myId ? 'loading' : null);
  const [forceNew, setForceNew] = useState(false);

  useEffect(() => {
    if (!myId) return;
    let alive = true;
    getResponse(myId)
      .then((r) => {
        if (!alive) return;
        if (!r) clearMyId();
        setMine(r);
      })
      .catch(() => alive && setMine(null));
    return () => {
      alive = false;
    };
  }, [myId]);

  if (mine === 'loading') {
    return (
      <section className="section card">
        <p className="muted">回答状況を確認しています…</p>
      </section>
    );
  }

  if (mine && !forceNew) {
    return (
      <section className="section card card--answered" aria-labelledby="answered-title">
        <p className="card__eyebrow">回答済み</p>
        <h2 id="answered-title" className="card__title">{mine.name} さんの回答を受け付けています</h2>
        <p className="muted">この端末から回答済みです。回答は1人1件のため、内容を変えたい場合は編集してください。</p>
        <div className="stack-buttons">
          <a className="btn btn--primary btn--lg" href={`#/edit/${mine.id}`}>
            回答を確認・編集する
          </a>
          <a className="btn btn--secondary" href="#/results">
            みんなの集計結果を見る
          </a>
        </div>
        <button type="button" className="link-button" onClick={() => setForceNew(true)}>
          この端末を共有していて、別の人として回答する
        </button>
      </section>
    );
  }

  return <NameForm />;
}

function NameForm() {
  const { draft, reset } = useDraft();
  const [name, setName] = useState(draft.editId ? '' : draft.name);
  const [error, setError] = useState('');
  const [existing, setExisting] = useState(null);
  const [checking, setChecking] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const v = cleanName(name);
    if (!v) return setError('名前を入力してください。');
    if (v.length > NAME_MAX_LENGTH) return setError(`名前は${NAME_MAX_LENGTH}文字以内で入力してください。`);
    // すでに同じ名前の回答があれば、新規ではなく編集へ案内する
    setChecking(true);
    try {
      const found = findByName(await fetchResponses(), v);
      if (found) {
        setExisting(found);
        return;
      }
    } catch (err) {
      setError(messageFor(err));
      return;
    } finally {
      setChecking(false);
    }
    // 新規回答なので以前の下書き（他の人の編集中データなど）は破棄。同じ名前の下書きなら選択を引き継ぐ
    if (draft.editId || draft.name !== v) reset({ name: v });
    navigate('/mode');
  };

  return (
    <section className="section card card--form" aria-labelledby="name-title">
      <StepIndicator current={1} />
      <h2 id="name-title" className="card__title">日程アンケートに回答する</h2>
      <form onSubmit={submit} noValidate>
        <label htmlFor="name" className="field__label">
          名前<span className="field__sub">（Discord名、ニックネーム）</span>
        </label>
        <input
          id="name"
          className={`input ${error ? 'is-invalid' : ''}`}
          value={name}
          maxLength={NAME_MAX_LENGTH + 10}
          autoComplete="nickname"
          placeholder="例：ゆきだるま"
          onChange={(e) => {
            setName(e.target.value);
            setError('');
            setExisting(null);
          }}
          aria-invalid={!!error}
          aria-describedby="name-help"
        />
        <p id="name-help" className={error ? 'field__error' : 'field__help'}>
          {error || 'みんなが分かる名前にしてください。集計結果で公開されます。'}
        </p>
        {existing && (
          <div className="notice notice--warn existing-notice" role="alert">
            <p>
              「<strong>{existing.name}</strong>」さんはすでに回答済みです。ご本人なら回答を編集してください。別の方の場合は、区別できる名前（例：名前＋イニシャル）にしてください。
            </p>
            <a className="btn btn--primary btn--sm" href={`#/edit/${existing.id}`}>
              {existing.name} さんの回答を編集する
            </a>
          </div>
        )}
        <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={checking}>
          {checking ? '確認しています…' : '日程アンケートを開始する'}
        </button>
      </form>
      <div className="edit-entry">
        <p className="muted small">すでに回答した方はこちら</p>
        <a className="btn btn--secondary btn--block" href="#/edit">
          回答を編集する（名簿から名前を選ぶ）
        </a>
      </div>
    </section>
  );
}

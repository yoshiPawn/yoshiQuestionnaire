import { useEffect, useMemo, useState } from 'react';
import { useToast } from '../components/Toast.jsx';
import { MODE_LABEL, NAME_MAX_LENGTH } from '../config/camp.js';
import { navigate } from '../hooks/useHashRoute.js';
import { fetchResponses, getResponse, updateResponse } from '../lib/api.js';
import { formatRange, groupRanges } from '../lib/dates.js';
import { describeAnswer } from '../lib/describe.js';
import { saveMyId } from '../lib/deviceMemory.js';
import { messageFor } from '../lib/errors.js';
import { cleanName, nameKey } from '../lib/names.js';
import { useDraft } from '../state/DraftContext.jsx';
import StepIndicator from '../components/StepIndicator.jsx';

/** ⑦ 回答編集：#/edit → 名簿から選ぶ / #/edit/<回答ID> → 編集 */
export default function Edit({ params }) {
  const id = params[0];
  return id ? <EditById key={id} id={id} /> : <Roster />;
}

const fmtTime = (d) => new Date(d).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });

/** 回答済みの人の名簿 */
function Roster() {
  const [state, setState] = useState({ loading: true, list: [], error: '' });
  const [query, setQuery] = useState('');

  useEffect(() => {
    let alive = true;
    fetchResponses()
      .then((list) => alive && setState({ loading: false, list, error: '' }))
      .catch((e) => alive && setState({ loading: false, list: [], error: messageFor(e) }));
    return () => {
      alive = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = nameKey(query);
    return [...state.list]
      .sort((a, b) => a.name.localeCompare(b.name, 'ja'))
      .filter((r) => !q || nameKey(r.name).includes(q));
  }, [state.list, query]);

  return (
    <section className="section narrow">
      <h2 className="page-title">回答を編集する</h2>
      <p className="muted lead">回答済みの人の名簿です。自分の名前を選ぶと、名前・回答方法・日程を編集できます。</p>

      {state.error && <div className="notice notice--error">{state.error}</div>}

      {state.loading ? (
        <div className="card center">
          <span className="spinner spinner--dark" aria-hidden="true" />
          <p className="muted">名簿を読み込んでいます…</p>
        </div>
      ) : state.list.length === 0 ? (
        <div className="card center">
          <p className="muted">まだ回答がありません。</p>
          <a className="btn btn--primary" href="#/">
            回答する
          </a>
        </div>
      ) : (
        <div className="card roster">
          {state.list.length > 6 && (
            <input
              className="input roster__search"
              type="search"
              placeholder="名前で絞り込み"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="名前で絞り込み"
            />
          )}
          <p className="muted small">{state.list.length}人が回答済み</p>
          <ul className="roster__list">
            {filtered.map((r) => (
              <li key={r.id}>
                <a className="roster__item" href={`#/edit/${r.id}`}>
                  <span className="roster__name">{r.name}</span>
                  <span className={`mode-pill mode-pill--${r.mode} mode-pill--sm`}>{r.mode === 'available' ? '行ける日' : '行けない日'}</span>
                  <span className="roster__arrow" aria-hidden="true">
                    ›
                  </span>
                </a>
              </li>
            ))}
          </ul>
          {!filtered.length && <p className="muted center">「{query}」に一致する名前はありません。</p>}
        </div>
      )}

      <div className="stack-buttons">
        <a className="btn btn--ghost btn--block" href="#/">
          まだ回答していない方はこちら
        </a>
      </div>
    </section>
  );
}

function EditById({ id }) {
  const [state, setState] = useState({ status: 'loading', response: null, error: '' });

  useEffect(() => {
    let alive = true;
    getResponse(id)
      .then((r) => alive && setState(r ? { status: 'ok', response: r, error: '' } : { status: 'notfound', response: null, error: '' }))
      .catch((e) => alive && setState({ status: 'error', response: null, error: messageFor(e) }));
    return () => {
      alive = false;
    };
  }, [id]);

  if (state.status === 'loading') {
    return (
      <section className="section narrow card center">
        <span className="spinner spinner--dark" aria-hidden="true" />
        <p className="muted">回答を読み込んでいます…</p>
      </section>
    );
  }
  if (state.status !== 'ok') {
    return (
      <section className="section narrow card">
        <div className="notice notice--error">{state.status === 'notfound' ? messageFor('NOT_FOUND') : state.error}</div>
        <a className="btn btn--primary btn--block" href="#/edit">
          名簿に戻る
        </a>
      </section>
    );
  }
  return <EditForm response={state.response} onSaved={(r) => setState({ status: 'ok', response: r, error: '' })} />;
}

function EditForm({ response, onSaved }) {
  const { loadFromResponse, update } = useDraft();
  const toast = useToast();
  const [name, setName] = useState(response.name);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const isA = response.mode === 'available';
  const summary = describeAnswer(response.mode, { start: response.picked_dates[0], picked: response.picked_dates });
  const clean = cleanName(name);
  const nameChanged = clean !== response.name;

  const validName = () => {
    if (!clean) return setError('名前を入力してください。'), false;
    if (clean.length > NAME_MAX_LENGTH) return setError(`名前は${NAME_MAX_LENGTH}文字以内で入力してください。`), false;
    return true;
  };

  const editSchedule = () => {
    if (!validName()) return;
    loadFromResponse(response);
    update({ name: clean });
    navigate('/mode');
  };

  const saveName = async () => {
    if (!validName() || saving) return;
    setSaving(true);
    try {
      const r = await updateResponse(response.id, { name: clean, mode: response.mode, picked: response.picked_dates });
      saveMyId(r.id);
      onSaved(r);
      toast('名前を更新しました', 'success');
    } catch (e) {
      setError(messageFor(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="section narrow">
      <StepIndicator current={1} editing />
      <h2 className="page-title">{response.name} さんの回答</h2>
      <div className="card">
        <p className="muted small">最終更新：{fmtTime(response.updated_at)}</p>

        <label htmlFor="edit-name" className="field__label">
          名前<span className="field__sub">（Discord名、ニックネーム）</span>
        </label>
        <input
          id="edit-name"
          className={`input ${error ? 'is-invalid' : ''}`}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError('');
          }}
        />
        {error && <p className="field__error">{error}</p>}
        {nameChanged && (
          <button type="button" className="btn btn--secondary btn--block" onClick={saveName} disabled={saving}>
            {saving ? '保存しています…' : '名前だけ変更して保存する'}
          </button>
        )}

        <div className="current-answer">
          <p className="field__label">現在の回答</p>
          <span className={`mode-pill mode-pill--${response.mode}`}>{MODE_LABEL[response.mode]}</span>
          {summary.ranges.length ? (
            <ul className="range-list">
              {groupRanges(response.dates).map((r) => (
                <li key={r[0]} className={isA ? 'is-ok' : 'is-ng'}>
                  {formatRange(r)}
                </li>
              ))}
            </ul>
          ) : (
            <p>行けない日なし（全日程行ける）</p>
          )}
          <p className="muted small">{summary.text}</p>
        </div>

        <button type="button" className="btn btn--primary btn--lg btn--block" onClick={editSchedule}>
          回答方法・日程を変更する ›
        </button>
      </div>

      <div className="stack-buttons">
        <a className="btn btn--ghost btn--block" href="#/edit">
          ‹ 名簿に戻る
        </a>
      </div>
    </section>
  );
}

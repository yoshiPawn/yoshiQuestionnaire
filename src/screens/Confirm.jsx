import { useEffect, useState } from 'react';
import StepIndicator from '../components/StepIndicator.jsx';
import { useToast } from '../components/Toast.jsx';
import { MODE_LABEL } from '../config/camp.js';
import { navigate } from '../hooks/useHashRoute.js';
import { submitResponse, updateResponse } from '../lib/api.js';
import { formatRange } from '../lib/dates.js';
import { describeAnswer } from '../lib/describe.js';
import { codeOf, messageFor } from '../lib/errors.js';
import { saveMyId } from '../lib/deviceMemory.js';
import { pickedForSave, useDraft } from '../state/DraftContext.jsx';

export const DONE_KEY = 'wc2027.done';

/** ⑤ 回答内容確認 */
export default function Confirm() {
  const { draft, reset } = useDraft();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const summary = describeAnswer(draft.mode, draft);
  const isEdit = !!draft.editId;

  useEffect(() => {
    if (!draft.name) navigate('/', { replace: true });
    else if (!draft.mode) navigate('/mode', { replace: true });
  }, [draft.name, draft.mode]);

  const save = async () => {
    if (saving) return; // 二重送信防止
    setSaving(true);
    setError('');
    const payload = { name: draft.name, mode: draft.mode, picked: pickedForSave(draft) };
    try {
      const saved = isEdit ? await updateResponse(draft.editId, payload) : await submitResponse(payload);
      saveMyId(saved.id);
      sessionStorage.setItem(DONE_KEY, JSON.stringify({ id: saved.id, name: saved.name, isEdit }));
      reset();
      toast(isEdit ? '回答を更新しました' : '回答を保存しました', 'success');
      navigate('/done', { replace: true });
    } catch (e) {
      setError(messageFor(e));
      toast('保存できませんでした', 'error');
      setSaving(false);
      if (codeOf(e) === 'DUPLICATE_NAME') document.getElementById('confirm-error')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  if (!draft.mode) return null;

  return (
    <section className="section narrow">
      <StepIndicator current={4} editing={isEdit} />
      <h2 className="page-title">{isEdit ? '変更内容の確認' : '回答内容の確認'}</h2>

      <dl className="confirm-list card">
        <div className="confirm-list__row">
          <dt>名前</dt>
          <dd className="confirm-list__name">{draft.name}</dd>
        </div>
        <div className="confirm-list__row">
          <dt>回答モード</dt>
          <dd>
            <span className={`mode-pill mode-pill--${draft.mode}`}>{MODE_LABEL[draft.mode]}</span>
          </dd>
        </div>
        <div className="confirm-list__row">
          <dt>{draft.mode === 'available' ? '行ける日' : '行けない日'}</dt>
          <dd>
            {summary.ranges.length ? (
              <ul className="range-list">
                {summary.ranges.map((r) => (
                  <li key={r[0]} className={draft.mode === 'available' ? 'is-ok' : 'is-ng'}>
                    {formatRange(r)}
                  </li>
                ))}
              </ul>
            ) : (
              <span>なし（全日程行ける）</span>
            )}
          </dd>
        </div>
        <div className="confirm-list__row">
          <dt>選択内容の説明</dt>
          <dd className="confirm-list__desc">{summary.text}</dd>
        </div>
      </dl>

      {error && (
        <div id="confirm-error" className="notice notice--error" role="alert">
          {error}
          {codeOf(error) === 'DUPLICATE_NAME' || error.includes('すでに回答済み') ? (
            <div className="notice__actions">
              <a className="btn btn--secondary btn--sm" href={isEdit ? `#/edit/${draft.editId}` : '#/'}>
                名前を変更する
              </a>
              {!isEdit && (
                <a className="btn btn--secondary btn--sm" href="#/edit">
                  名簿から自分の回答を編集する
                </a>
              )}
            </div>
          ) : null}
        </div>
      )}

      <div className="stack-buttons">
        <button type="button" className="btn btn--primary btn--lg btn--block" onClick={save} disabled={saving || !summary.ready}>
          {saving ? (
            <>
              <span className="spinner" aria-hidden="true" /> 保存しています…
            </>
          ) : isEdit ? (
            'この内容で更新する'
          ) : (
            'この内容で回答する'
          )}
        </button>
        <a className="btn btn--ghost btn--block" href="#/calendar" aria-disabled={saving}>
          ‹ 日程を修正する
        </a>
      </div>
    </section>
  );
}

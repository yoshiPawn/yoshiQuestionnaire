const STEPS = ['名前', '回答方法', '日程', '確認'];

export default function StepIndicator({ current, editing = false }) {
  return (
    <ol className="steps" aria-label="回答の進み具合">
      {STEPS.map((label, i) => {
        const n = i + 1;
        const state = n < current ? 'done' : n === current ? 'current' : 'todo';
        return (
          <li key={label} className={`steps__item is-${state}`} aria-current={state === 'current' ? 'step' : undefined}>
            <span className="steps__dot">{state === 'done' ? '✓' : n}</span>
            <span className="steps__label">{n === 1 && editing ? '編集' : label}</span>
          </li>
        );
      })}
    </ol>
  );
}

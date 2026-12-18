import { useState } from 'react';
import { CircleCheck, CircleX, LoaderCircle, Plus, Trash2 } from 'lucide-react';
import { VISIBLE_CASES, type DsaProblem } from '@shared/dsa';
import { Button } from '../../components/ui';
import { useMessages } from '../../lib/messages';
import type { CaseInput, CasesResponse } from '../../runner/sandbox';
import { messages } from './messages';
import type { Submission } from './progress';

export interface RunOutcome { kind: 'run' | 'submit'; response: CasesResponse }

interface TestsPanelProps {
  problem: DsaProblem;
  customCases: CaseInput[];
  onCustomCases: (cases: CaseInput[]) => void;
  outcome: RunOutcome | null;
  running: boolean;
  submissions: Submission[];
}

const show = (value: unknown) => (value === undefined ? 'undefined' : JSON.stringify(value));

export function TestsPanel({ problem, customCases, onCustomCases, outcome, running, submissions }: TestsPanelProps) {
  const m = useMessages(messages);
  const [args, setArgs] = useState('');
  const [expected, setExpected] = useState('');
  const [invalid, setInvalid] = useState(false);
  const examples = problem.cases.slice(0, VISIBLE_CASES);

  function add() {
    try {
      const parsed = JSON.parse(args) as unknown;
      if (!Array.isArray(parsed)) throw new Error('array');
      onCustomCases([...customCases, { args: parsed, expected: JSON.parse(expected) as unknown }]);
      setArgs('');
      setExpected('');
      setInvalid(false);
    } catch {
      setInvalid(true);
    }
  }

  const results = outcome?.response.results ?? [];
  const passed = results.filter((result) => result.passed).length;
  // A submission shows the first failing case only, like an online judge.
  const shown = outcome?.kind === 'submit'
    ? results.map((result, index) => ({ result, index })).filter(({ result }) => !result.passed).slice(0, 1)
    : results.map((result, index) => ({ result, index }));

  return (
    <div className="tests" data-testid="tests">
      <ul className="case-list">
        {[...examples, ...customCases].map((item, index) => (
          <li key={index}>
            <span className="panel-label">{m.case(index + 1)}</span>
            <code>{item.args.map(show).join(', ')}</code> → <code>{show(item.expected)}</code>
            {index >= examples.length && <button type="button" className="icon-btn" aria-label={m.removeCase} title={m.removeCase} onClick={() => onCustomCases(customCases.filter((_, i) => i !== index - examples.length))}><Trash2 size={12} /></button>}
          </li>
        ))}
      </ul>
      <form className="case-form" onSubmit={(event) => { event.preventDefault(); add(); }}>
        <label className="field"><span>{m.args}</span><input value={args} onChange={(event) => setArgs(event.target.value)} placeholder={JSON.stringify(examples[0].args)} /></label>
        <label className="field"><span>{m.expected}</span><input value={expected} onChange={(event) => setExpected(event.target.value)} placeholder={show(examples[0].expected)} /></label>
        <Button type="submit" size="sm"><Plus size={14} />{m.addCase}</Button>
        {invalid && <span className="form-error">{m.invalidCase}</span>}
      </form>

      <h4>{m.result}</h4>
      {running ? <p className="muted small"><LoaderCircle size={13} className="spin" /> {m.running}</p> : !outcome ? <p className="muted small">{m.notRun}</p> : (
        <div aria-live="polite">
          {outcome.response.error ? <pre className="run-error" data-testid="run-error">{outcome.response.error}</pre> : (
            <p className={`run-summary ${passed === results.length ? 'ok' : 'error'}`} data-testid="run-summary">
              {passed === results.length ? m.passedAll(passed) : m.passedSome(passed, results.length)}
            </p>
          )}
          {shown.map(({ result, index }) => (
            <div key={index} className={`case-result ${result.passed ? 'ok' : 'error'}`}>
              <strong>{result.passed ? <CircleCheck size={13} /> : <CircleX size={13} />}{m.case(index + 1)}</strong>
              <dl>
                <dt>{m.input}</dt><dd><code>{result.args.map(show).join(', ')}</code></dd>
                <dt>{m.actual}</dt><dd><code>{result.error ?? show(result.actual)}</code></dd>
                <dt>{m.expectedLabel}</dt><dd><code>{show(result.expected)}</code></dd>
                {result.logs.length > 0 && <><dt>{m.console}</dt><dd><pre>{result.logs.join('\n')}</pre></dd></>}
              </dl>
            </div>
          ))}
        </div>
      )}

      {submissions.length > 0 && (
        <>
          <h4>{m.submissions}</h4>
          <ul className="submission-list">
            {submissions.map((item) => (
              <li key={item.at} className={item.passed === item.total ? 'ok' : 'error'}>
                <span>{item.passed}/{item.total}</span><span>{item.language}</span><time dateTime={item.at}>{new Date(item.at).toLocaleString()}</time>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

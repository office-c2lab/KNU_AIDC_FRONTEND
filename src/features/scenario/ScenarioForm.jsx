import { useState } from 'react';
import ScenarioDetailBody from './ScenarioDetailBody.jsx';
import ScenarioEquipmentPicker from './ScenarioEquipmentPicker.jsx';
import ScenarioResponse from './ScenarioResponse.jsx';
import ScenarioResponseSections from './ScenarioResponseSections.jsx';

const responseFields = ['faults', 'recovery', 'steps'];

function ResponseInput({ name, scenario, labelledBy }) {
  return (
    <textarea
      className="admin-scenario-inline-field"
      aria-labelledby={labelledBy}
      name={name}
      rows={3}
      maxLength={3000}
      placeholder="한 줄에 한 항목씩 입력하세요"
      defaultValue={scenario?.[name].join('\n')}
    />
  );
}

export default function ScenarioForm({ scenario, heading, onCancel, onSave, onSaved }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const editing = Boolean(scenario);

  async function submit(event) {
    event.preventDefault();
    if (submitting) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const fields = {
      name: data.get('name'),
      goal: data.get('goal'),
      description: data.get('description'),
      assetIds: data.getAll('equipment'),
    };
    if (![fields.name, fields.goal, fields.description].every(value => value.trim())) {
      setError('시나리오 이름, 교육 목표, 설명을 모두 입력해주세요.');
      return;
    }

    for (const name of responseFields) {
      if (data.has(name)) {
        fields[name] = data
          .get(name)
          .split(/\r?\n/)
          .map(line => line.trim())
          .filter(Boolean);
      }
    }

    setError('');
    setSubmitting(true);
    try {
      const result = await onSave(fields);
      if (form.isConnected) onSaved?.(result);
    } catch (failure) {
      if (form.isConnected) setError(failure.message);
    } finally {
      if (form.isConnected) setSubmitting(false);
    }
  }

  return (
    <form
      className="admin-scenario-editor-form"
      onSubmit={submit}
      onInput={() => error && setError('')}
    >
      <fieldset className="admin-scenario-editor-fields" disabled={submitting}>
        <ScenarioDetailBody
          heading={
            <>
              {heading}
              <input
                className="admin-scenario-inline-field admin-scenario-title-input"
                name="name"
                required
                maxLength={100}
                defaultValue={scenario?.name}
                aria-label="시나리오 이름"
                placeholder="시나리오 이름을 입력하세요"
              />
              {scenario && <span className="admin-scenario-code">{scenario.code}</span>}
            </>
          }
          description={
            <textarea
              className="admin-scenario-inline-field"
              name="description"
              aria-labelledby="scenario-description-title"
              rows={4}
              required
              maxLength={3000}
              defaultValue={scenario?.description.join('\n\n')}
              placeholder="시나리오 상황과 실습 내용을 입력하세요"
            />
          }
          goal={
            <textarea
              className="admin-scenario-inline-field"
              name="goal"
              aria-labelledby="scenario-goals-title"
              rows={2}
              required
              maxLength={500}
              defaultValue={scenario?.goal}
              placeholder="교육 목표를 입력하세요"
            />
          }
          equipment={<ScenarioEquipmentPicker scenario={scenario} />}
        >
          {scenario?.twin ? (
            <ScenarioResponse scenario={scenario} />
          ) : (
            <ScenarioResponseSections
              faults={
                <ResponseInput
                  name="faults"
                  scenario={scenario}
                  labelledBy="scenario-faults-title"
                />
              }
              recovery={
                <ResponseInput
                  name="recovery"
                  scenario={scenario}
                  labelledBy="scenario-recovery-title"
                />
              }
              steps={
                <ResponseInput name="steps" scenario={scenario} labelledBy="scenario-flow-title" />
              }
            />
          )}
          {error && (
            <p className="admin-scenario-register-error" role="alert">
              {error}
            </p>
          )}
        </ScenarioDetailBody>
      </fieldset>
      <footer className="admin-scenario-run admin-scenario-editor-actions">
        <button
          type="button"
          className="admin-scenario-editor-cancel"
          onClick={onCancel}
          disabled={submitting}
        >
          취소
        </button>
        <button type="submit" className="admin-scenario-register-button" disabled={submitting}>
          {editing ? '저장' : submitting ? '등록 중…' : '등록'}
        </button>
      </footer>
    </form>
  );
}

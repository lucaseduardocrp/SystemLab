import { careerRoles, seniorities, targetRoles, type CareerRole, type RoleGroup, type Seniority } from '@shared/career/roles';
import { useI18n } from '../../i18n';
import { useMessages } from '../../lib/messages';
import { messages } from './messages';
import type { TransitionChoice } from './plan';

const groups: RoleGroup[] = ['engineering', 'cloud', 'security', 'infrastructure', 'other'];

export const validChoice = (choice: Partial<TransitionChoice>): choice is TransitionChoice => Boolean(choice.from && choice.to && choice.level && choice.from !== choice.to);

export function TransitionFields({ value, onChange }: { value: Partial<TransitionChoice>; onChange: (value: Partial<TransitionChoice>) => void }) {
  const m = useMessages(messages);
  const { locale } = useI18n();
  const options = (roles: CareerRole[]) => groups.map((group) => {
    const items = roles.filter((role) => role.group === group);
    return items.length > 0 && <optgroup key={group} label={m.groups[group]}>{items.map((role) => <option key={role.id} value={role.id}>{role.title[locale]}</option>)}</optgroup>;
  });
  const target = targetRoles.find((role) => role.id === value.to)?.target;
  return (
    <div className="panel career-fields" data-testid="transition-fields">
      <label>{m.from}<select data-testid="career-from" value={value.from ?? ''} onChange={(event) => onChange({ ...value, from: event.target.value, to: value.to === event.target.value ? undefined : value.to })}><option value="">{m.choose}</option>{options(careerRoles)}</select></label>
      <label>{m.level}<select data-testid="career-level" value={value.level ?? 'mid'} onChange={(event) => onChange({ ...value, level: event.target.value as Seniority })}>{seniorities.map((level) => <option key={level} value={level}>{m.levels[level]}</option>)}</select></label>
      <label>{m.to}<select data-testid="career-to" value={value.to ?? ''} onChange={(event) => onChange({ ...value, to: event.target.value })}><option value="">{m.choose}</option>{options(targetRoles.filter((role) => role.id !== value.from))}</select></label>
      {target && <p className="muted small">{target.summary[locale]}</p>}
    </div>
  );
}

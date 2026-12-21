import type { KeyboardEvent, ReactNode } from 'react';
import { skillAreas } from '@shared/interview/skills';
import type { SkillState } from '@shared/interview/compute';
import type { Locale } from '@shared/i18n/locale';

const WIDTH = 940;
const HEIGHT = 720;
const CENTER = { x: WIDTH / 2, y: HEIGHT / 2 };
const AREA_RADIUS = 140;
const SKILL_RADIUS = 278;

const at = (angle: number, radius: number) => ({ x: CENTER.x + Math.cos(angle) * radius * 1.18, y: CENTER.y + Math.sin(angle) * radius });

function Pick({ selected, label, onPick, className = '', children }: { selected: boolean; label: string; onPick: () => void; className?: string; children: ReactNode }) {
  return (
    <g
      role="button" tabIndex={0} aria-label={label} aria-pressed={selected} className={`skill-node${selected ? ' selected' : ''}${className}`} onClick={onPick}
      onKeyDown={(event: KeyboardEvent) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onPick(); } }}
    >
      {children}
    </g>
  );
}

/** A radial map: you in the middle, the areas around, and each area's skills fanned outward. */
export function SkillsGraph({ states, locale, selected, onSelect, matches, you, title }: {
  states: Record<string, SkillState>; locale: Locale; selected: string; onSelect: (id: string) => void; matches: (id: string) => boolean; you: string; title: string;
}) {
  // Each area gets a slice as wide as its number of skills, so the crowded ones do not overlap.
  const step = (Math.PI * 2) / skillAreas.reduce((sum, area) => sum + area.skills.length, 0);
  let start = -Math.PI / 2 - (skillAreas[0].skills.length * step) / 2;
  return (
    <svg className="skills-graph" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="group" aria-label={title}>
      {skillAreas.map((area) => {
        const slice = area.skills.length * step;
        const angle = start + slice / 2;
        start += slice;
        const hub = at(angle, AREA_RADIUS);
        return (
          <g key={area.id}>
            <line className="skill-link" x1={CENTER.x} y1={CENTER.y} x2={hub.x} y2={hub.y} />
            {area.skills.map((skill, index) => {
              const spread = angle + ((index - (area.skills.length - 1) / 2) * slice) / area.skills.length;
              const point = at(spread, SKILL_RADIUS + (index % 2) * 34);
              const state = states[skill.id];
              return (
                <g key={skill.id}>
                  <line className="skill-link" x1={hub.x} y1={hub.y} x2={point.x} y2={point.y} />
                  <Pick selected={selected === skill.id} label={skill.label[locale]} onPick={() => onSelect(skill.id)} className={`${state.score === null ? '' : ' tested'}${matches(skill.id) ? '' : ' dim'}`}>
                    <title>{`${skill.label[locale]}${state.score === null ? '' : ` · ${state.score}`}`}</title>
                    <circle className={`skill-dot status-${state.status}`} cx={point.x} cy={point.y} r={state.score === null ? 9 : 9 + state.score / 12} />
                    <text x={point.x} y={point.y + 32} textAnchor="middle">{skill.label[locale]}</text>
                  </Pick>
                </g>
              );
            })}
            <Pick selected={selected === area.id} label={area.label[locale]} onPick={() => onSelect(area.id)}>
              <circle className="skill-hub" cx={hub.x} cy={hub.y} r="17" />
              <text className="hub-label" x={hub.x} y={hub.y - 24} textAnchor="middle">{area.label[locale]}</text>
            </Pick>
          </g>
        );
      })}
      <Pick selected={selected === 'you'} label={you} onPick={() => onSelect('you')}>
        <circle className="skill-you" cx={CENTER.x} cy={CENTER.y} r="34" />
        <text className="you-label" x={CENTER.x} y={CENTER.y + 5} textAnchor="middle">{you}</text>
      </Pick>
    </svg>
  );
}

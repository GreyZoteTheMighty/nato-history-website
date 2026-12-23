// On the 1945 map, colonies are drawn as part of their ruler's empire, never as countries.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Topology } from 'topojson-specification';
import cards from '../src/data/cards.json';
import { projectTopology } from '../src/lib/mapData';
import { storyFill } from '../src/lib/mapStyle';
import { empireName } from '../src/lib/membership';
import type { Card } from '../src/lib/types';

const load = (id: string) => projectTopology(id, JSON.parse(readFileSync(join(__dirname, '..', 'public', 'maps', `${id}.topo.json`), 'utf8')) as Topology);

describe('colonies on the 1945 map', () => {
  const state = load('1945-allies-axis');
  const empires = state.shapes.filter((s) => s.props.owner);

  it('has no colony shape of its own', () => {
    for (const s of empires) expect(s.props.id).toBe(`empire-${s.props.owner}`);
    const ids = new Set(state.shapes.map((s) => s.props.id));
    for (const id of ['dza', 'mar', 'nga', 'lby', 'gw490', 'gw540']) expect(ids.has(id)).toBe(false);
  });

  it('joins touching colonies of one ruler and keeps independent countries', () => {
    const block = empires.find((s) => s.props.cs.includes('Algeria'))!;
    for (const name of ['Morocco', 'Tunisia', 'Senegal', 'Chad', 'Gabon']) expect(block.props.cs).toContain(name);
    expect(block.props.owner).toBe('fra');
    for (const id of ['egy', 'eth', 'lbr', 'zaf']) expect(state.shapes.some((s) => s.props.id === id && s.props.kind === 'state')).toBe(true);
  });

  it('has unique keys, real outlines and a name for every empire', () => {
    expect(new Set(state.shapes.map((s) => s.props.key)).size).toBe(state.shapes.length);
    for (const s of empires) {
      expect(s.d).not.toBe('');
      expect(empireName(s.props.owner!, state.date)).not.toBe(s.props.owner);
    }
  });

  it('colours each empire like its ruler', () => {
    const fill = storyFill((cards as Card[]).find((c) => c.id === 'intro-1945')!, 0);
    for (const s of empires) {
      const ruler = state.shapes.find((r) => r.props.id === s.props.owner)!;
      expect(fill(s.props)).toEqual(fill(ruler.props));
    }
  });

  it('leaves later maps unchanged', () => {
    expect(load('members-1949').shapes.some((s) => s.props.id.startsWith('empire-'))).toBe(false);
  });
});

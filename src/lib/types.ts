// Data model from the brief, "Part 2: Claude Code" → Data model.

export type Slot = 'left' | 'right' | 'top' | 'bottom';

export type CardKind = 'intro' | 'explainer' | 'wave' | 'event' | 'structure' | 'summit' | 'seeking' | 'summary';

export interface Card {
  id: string;
  kind: CardKind;
  date: string;
  title: string;
  summary: string;
  countryIds: string[];
  /** Country or area ids the card must not cover. */
  focus: string[];
  /** Summit cards: [host focus, member focus]. The id 'hostCity' stands for hostCity. */
  steps?: string[][];
  hostCity?: { name: string; lon: number; lat: number };
  /** Phones always use 'bottom'. */
  slot: Slot;
  /** e.g. '1945-allies-axis', 'members-1955'. */
  mapState: string;
  body?: string;
  contested?: Viewpoint[];
  /** Drawer key dates; on 'seeking' cards, the milestone list shown on the card. */
  keyDates?: { date: string; text: string }[];
  sourceIds: string[];
  /** EXTENSION: large label shown instead of the year, e.g. '1945–48', 'Article 5', 'Seeking to join'. */
  heading?: string;
  /** EXTENSION: the brief's one extra line when a Cold War crisis is the context for joining. */
  context?: string;
  /** EXTENSION: map details the standard story colouring cannot express (the intro maps, the 2008 promise). */
  map?: CardMap;
}

export type GroupFill = 'allies' | 'axis' | 'bloc' | 'member' | 'seeking';

export interface CardMap {
  /** Countries coloured as a group, each named in the card's map key. */
  groups?: { label: string; fill: GroupFill; ids: string[] }[];
  /** A dashed line along every border shared by a country in 'between' and one in 'and'. */
  line?: { label: string; between: string[]; and: string[] };
  markers?: { name: string; lon: number; lat: number }[];
  /** A short note shown under the card's text, e.g. 'Simplified: borders at the end of the war'. */
  note?: string;
}

export interface Country {
  id: string;
  name: string;
  joined?: string;
  waveId?: string;
  history?: string;
  keyEvents?: { date: string; text: string; sourceIds: string[] }[];
  note?: string;
  /**
   * EXTENSION to the brief's data model: membership of the Soviet bloc, then the
   * Warsaw Pact (from 14 May 1955), for the muted second shade on the map (1945–1991).
   */
  sovietBloc?: { from: string; to: string };
  /**
   * EXTENSION: the country whose card lists this area or territory (as a button), so its note
   * can be reached without clicking the map. Matches what the note itself says.
   */
  partOf?: string;
  sourceIds: string[];
}

export interface Wave {
  id: string;
  date: string;
  name: string;
  colorToken: string;
}

export interface Viewpoint {
  label: string;
  text: string;
  sourceIds: string[];
}

export interface Term {
  id: string;
  term: string;
  definition: string;
  sourceIds: string[];
}

export interface Source {
  id: string;
  author?: string;
  title: string;
  publisher: string;
  date?: string;
  url?: string;
  accessed: string;
}

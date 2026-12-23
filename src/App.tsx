import { StoryScroller } from './components/StoryScroller';
import cardsData from './data/cards.json';
import type { Card } from './lib/types';

const cards = cardsData as Card[];

export default function App() {
  return <StoryScroller cards={cards} />;
}

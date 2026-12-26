// A single cycle moves every card and always takes at least five swaps to solve.
export function shuffleTimeline(clues) {
  const cards = [...clues];
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * i);
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

// Only the cards move. Read the clock from the fixed slot underneath each one.
export function matchMemories(clues, cards) {
  const slots = {};
  for (const [index, card] of cards.entries()) {
    const [day, clock] = clues[index].time.split(' ');
    const [hour, minute] = clock.split(':').map(Number);
    slots[card.id] = { index, day: '月火水木金土日'.indexOf(day), minutes: hour * 60 + minute };
  }
  const { train, first, bread, sky, second, ao } = slots;
  return {
    opening: bread.minutes < 12 * 60,
    timetable: train.index + 1 === first.index,
    sunset: sky.day + 1 === second.day,
    interval: ao.day === second.day && ao.minutes - second.minutes === 27,
  };
}

// Rewinding to just before a send leaves every earlier send in place.
export function pastSends(clues, before) {
  const end = before === 'notice' ? clues.length : clues.findIndex(card => card.id === before);
  return clues.slice(0, end).filter(card => card.relevant);
}

require('../deck-stage.js');

describe('DeckStage Public API', () => {
  let deck;
  let slides;

  beforeEach(() => {
    document.body.innerHTML = `
      <deck-stage>
        <section data-label="Slide 1"></section>
        <section data-label="Slide 2"></section>
        <section data-label="Slide 3"></section>
      </deck-stage>
    `;

    deck = document.querySelector('deck-stage');

    // In JSDOM, slotchange might not fire automatically or synchronously
    // in the way we want for immediate testing. Let's trigger it manually
    // or call the internal setup if needed, but deck-stage sets up slot
    // listener and waits for slotchange.

    const slot = deck.shadowRoot.querySelector('slot');

    // Simulate slot assignment since JSDOM might not flatten correctly
    // or handle light DOM to shadow DOM slotting fully without some help
    const sectionElements = Array.from(deck.querySelectorAll('section'));

    // Override assignedElements just for testing since JSDOM's slotchange
    // might be flaky with connectedCallback timing
    slot.assignedElements = jest.fn(() => sectionElements);

    // Trigger slotchange manually to initialize slides
    slot.dispatchEvent(new Event('slotchange'));

    slides = sectionElements;
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  test('length returns total slide count', () => {
    expect(deck.length).toBe(3);
  });

  test('index returns current 0-based index', () => {
    expect(deck.index).toBe(0);
    expect(slides[0].hasAttribute('data-deck-active')).toBe(true);
  });

  test('next() advances to the next slide', () => {
    deck.next();
    expect(deck.index).toBe(1);
    expect(slides[0].hasAttribute('data-deck-active')).toBe(false);
    expect(slides[1].hasAttribute('data-deck-active')).toBe(true);
  });

  test('next() does not advance past the last slide', () => {
    deck.goTo(2);
    expect(deck.index).toBe(2);
    deck.next();
    expect(deck.index).toBe(2); // Should remain on the last slide
    expect(slides[2].hasAttribute('data-deck-active')).toBe(true);
  });

  test('prev() goes to the previous slide', () => {
    deck.goTo(2);
    deck.prev();
    expect(deck.index).toBe(1);
    expect(slides[2].hasAttribute('data-deck-active')).toBe(false);
    expect(slides[1].hasAttribute('data-deck-active')).toBe(true);
  });

  test('prev() does not go before the first slide', () => {
    deck.prev();
    expect(deck.index).toBe(0); // Should remain on the first slide
    expect(slides[0].hasAttribute('data-deck-active')).toBe(true);
  });

  test('goTo(i) navigates to specific slide index', () => {
    deck.goTo(2);
    expect(deck.index).toBe(2);
    expect(slides[2].hasAttribute('data-deck-active')).toBe(true);

    deck.goTo(1);
    expect(deck.index).toBe(1);
    expect(slides[1].hasAttribute('data-deck-active')).toBe(true);
  });

  test('goTo(i) clamps out of bounds values', () => {
    deck.goTo(10);
    expect(deck.index).toBe(2); // Clamped to max

    deck.goTo(-5);
    expect(deck.index).toBe(0); // Clamped to min
  });

  test('reset() goes back to the first slide', () => {
    deck.goTo(2);
    expect(deck.index).toBe(2);

    deck.reset();
    expect(deck.index).toBe(0);
    expect(slides[0].hasAttribute('data-deck-active')).toBe(true);
  });
});

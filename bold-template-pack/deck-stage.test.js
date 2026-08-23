require('./deck-stage.js');

describe('DeckStage Web Component', () => {
  let element;

  beforeEach(() => {
    document.body.innerHTML = '';
    element = document.createElement('deck-stage');
    document.body.appendChild(element);
  });

  afterEach(() => {
    if (element && element.parentNode) {
      element.parentNode.removeChild(element);
    }
  });

  test('should be registered as a custom element', () => {
    expect(customElements.get('deck-stage')).toBeDefined();
  });

  test('should have default designWidth and designHeight', () => {
    expect(element.designWidth).toBe(1920);
    expect(element.designHeight).toBe(1080);
  });

  test('should respect width and height attributes', () => {
    const customElement = document.createElement('deck-stage');
    customElement.setAttribute('width', '800');
    customElement.setAttribute('height', '600');
    document.body.appendChild(customElement);

    expect(customElement.designWidth).toBe(800);
    expect(customElement.designHeight).toBe(600);

    customElement.remove();
  });

  test('should create shadow DOM with correct structure', () => {
    expect(element.shadowRoot).not.toBeNull();

    const stage = element.shadowRoot.querySelector('.stage');
    expect(stage).not.toBeNull();

    const canvas = element.shadowRoot.querySelector('.canvas');
    expect(canvas).not.toBeNull();

    const slot = element.shadowRoot.querySelector('slot');
    expect(slot).not.toBeNull();
  });

  test('should handle programmatic navigation correctly', () => {
    // Add slides to test navigation
    const slide1 = document.createElement('section');
    const slide2 = document.createElement('section');
    const slide3 = document.createElement('section');

    element.appendChild(slide1);
    element.appendChild(slide2);
    element.appendChild(slide3);

    // Simulate slot change to collect slides
    const slot = element.shadowRoot.querySelector('slot');
    slot.dispatchEvent(new Event('slotchange'));

    expect(element.length).toBe(3);
    expect(element.index).toBe(0);

    // Test next()
    element.next();
    expect(element.index).toBe(1);

    // Test goTo()
    element.goTo(2);
    expect(element.index).toBe(2);

    // Test out of bounds goTo()
    element.goTo(5);
    expect(element.index).toBe(2); // Should clamp to max

    // Test prev()
    element.prev();
    expect(element.index).toBe(1);

    // Test reset()
    element.reset();
    expect(element.index).toBe(0);
  });
});

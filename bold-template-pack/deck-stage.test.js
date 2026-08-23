const assert = require('assert');
const test = require('node:test');
const fs = require('fs');
const path = require('path');

// Simple mocks for browser globals
global.HTMLElement = class HTMLElement {
  constructor() {}
  attachShadow() { return { append: () => {} }; }
  getAttribute() {}
  setAttribute() {}
  hasAttribute() {}
  addEventListener() {}
  removeEventListener() {}
  dispatchEvent() {}
};
global.customElements = { get: () => false, define: () => {} };
global.window = {
  addEventListener: () => {},
  removeEventListener: () => {},
  innerWidth: 1920,
  innerHeight: 1080
};
global.CustomEvent = class CustomEvent {};

const scriptContent = fs.readFileSync(path.join(__dirname, 'deck-stage.js'), 'utf8');

test('DeckStage._loadNotes', async (t) => {
    // Shared setup for defining the class once
    let DeckStageClass;
    global.customElements.define = (name, constructor) => {
        if (name === 'deck-stage') DeckStageClass = constructor;
    };
    eval(scriptContent);

    // Shared document mock structure
    const createMockDocument = (notesContent) => ({
        createElement: () => ({
            style: { setProperty: () => {} },
            appendChild: () => {},
            addEventListener: () => {},
            querySelector: () => ({ addEventListener: () => {} }),
            setAttribute: () => {},
            className: ''
        }),
        head: { appendChild: () => {} },
        getElementById: (id) => {
            if (id === 'speaker-notes' && notesContent !== null) {
                return { textContent: notesContent };
            }
            return null;
        }
    });

    await t.test('handles JSON parsing errors correctly', () => {
        global.document = createMockDocument('{"invalid": json'); // Invalid JSON

        const stage = new DeckStageClass();

        // Mock console.warn to verify it is called
        const originalWarn = console.warn;
        let warningCount = 0;
        let lastWarningArgs = null;
        console.warn = (...args) => {
            warningCount++;
            lastWarningArgs = args;
        };

        stage._loadNotes();

        assert.strictEqual(warningCount, 1, 'console.warn should be called once');
        assert.match(lastWarningArgs[0], /Failed to parse #speaker-notes JSON:/, 'Warning message should match expected format');
        assert.deepStrictEqual(stage._notes, [], 'stage._notes should be set to an empty array on failure');

        console.warn = originalWarn;
    });

    await t.test('loads valid JSON correctly', () => {
        global.document = createMockDocument('["Note 1", "Note 2"]');

        const stage = new DeckStageClass();
        stage._loadNotes();

        assert.deepStrictEqual(stage._notes, ["Note 1", "Note 2"]);
    });

    await t.test('sets empty array if no #speaker-notes element exists', () => {
        global.document = createMockDocument(null);

        const stage = new DeckStageClass();
        stage._loadNotes();

        assert.deepStrictEqual(stage._notes, []);
    });
});

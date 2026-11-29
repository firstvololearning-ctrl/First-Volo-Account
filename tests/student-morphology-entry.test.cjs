const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');

const source = fs.readFileSync('js/account-ui.js', 'utf8');
const morphologyHome = 'https://firstvololearning-ctrl.github.io/First-Volo-Morphology/';
const students = [
  { id: '11111111-1111-4111-8111-111111111111', display_name: 'Fictional Owl A', class_id: 'test-class' },
  { id: '22222222-2222-4222-8222-222222222222', display_name: 'Fictional Owl B', class_id: 'test-class' }
];

async function render({ entitled = true, classEnabled = true } = {}) {
  const dom = new JSDOM('<body><button id="signOutButton"></button><main id="accountContent"></main></body>', {
    url: 'https://example.test/', runScripts: 'outside-only'
  });
  const { window } = dom;
  window.FirstVoloAccountSupabase = { client: {} };
  window.FirstVoloAccountAuth = {};
  window.FirstVoloAccountReturnTargets = {
    destinationFor: key => key === 'morphology' ? morphologyHome : null,
    detailedProgressFor: key => key === 'morphology' ? `${morphologyHome}program-progress.html` : null
  };
  window.FirstVoloAccountData = {
    definitions: [],
    getAccountSnapshot: async () => ({
      user: { id: 'fictional-educator', user_metadata: {} },
      entitlements: entitled ? [{ product_key: 'first-volo-morphology' }] : [],
      classProductAccess: classEnabled ? [{ class_id: 'test-class', product_key: 'first-volo-morphology' }] : [],
      classes: [{ id: 'test-class', name: 'Fictional class' }],
      students
    })
  };
  window.eval(source);
  await new Promise(setImmediate);
  return dom;
}

test('each student can open Morphology with that student selected', async () => {
  const dom = await render();
  try {
    const cards = dom.window.document.querySelectorAll('.student-item');
    assert.equal(cards.length, students.length);
    cards.forEach((card, index) => {
      const links = [...card.querySelectorAll('a')];
      const open = links.find(link => link.textContent === 'Open Morphology');
      const progress = links.find(link => link.textContent === 'View Morphology Progress →');
      assert.equal(open.href, `${morphologyHome}?studentId=${students[index].id}`);
      assert.equal(progress.href, `${morphologyHome}program-progress.html?studentId=${students[index].id}`);
    });
  } finally { dom.window.close(); }
});

for (const settings of [{ entitled: false }, { classEnabled: false }]) {
  test(`Morphology links respect ${settings.entitled === false ? 'educator entitlement' : 'class product access'}`, async () => {
    const dom = await render(settings);
    try {
      const links = dom.window.document.querySelectorAll('.student-item a');
      assert.equal(links.length, 0);
    } finally { dom.window.close(); }
  });
}

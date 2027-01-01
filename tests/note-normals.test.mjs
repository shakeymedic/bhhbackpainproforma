// The copyable note must not record a finding as normal until the clinician has ticked that
// it was asked or examined (committee review 1 Jan 2027: a fresh form said "CES screen
// Negative", "Saddle sensation: intact", "5/5 throughout" and "SLR Negative").
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { openPage, closeBrowser, set, text } from './helpers.mjs';

after(closeBrowser);
const note = (p) => text(p, '#epr-output');

for (const file of ['index.html', 'generic/index.html']) {
    test(`${file}: a fresh form records nothing as normal`, async () => {
        const p = await openPage(file);
        await set(p, '#ex_temp', '36.8'); // any change redraws the note
        const n = await note(p);
        assert.doesNotMatch(n, /CES screen: Negative/);
        assert.doesNotMatch(n, /Saddle sensation: intact/);
        assert.doesNotMatch(n, /5\/5 throughout/);
        assert.doesNotMatch(n, /Normal throughout/);
        assert.doesNotMatch(n, /SLR:.*Negative/);
        assert.match(n, /CES screen: \[not documented/);
        assert.match(n, /Saddle sensation: \[not tested\]/);
        assert.match(n, /SLR: \[not tested\]/);
        assert.match(n, /Power \(R\/L\): \[not examined\]/);
        assert.match(n, /Sensation \(R\/L\): \[not examined\]/);
        assert.deepEqual(p.errors, []);
    });

    test(`${file}: ticking what was done records the normal findings`, async () => {
        const p = await openPage(file);
        for (const id of ['ces_asked', 'ex_saddle_tested', 'slr_done', 'neuro_power_done', 'neuro_sens_done']) await set(p, `#${id}`, true);
        const n = await note(p);
        assert.match(n, /CES screen: Negative — asked about bladder, bowel, saddle and sexual symptoms/);
        assert.match(n, /Saddle sensation: intact/);
        assert.match(n, /SLR:.*Negative/);
        assert.match(n, /5\/5 throughout/);
        assert.match(n, /Normal throughout/);
    });

    test(`${file}: positive findings still show without the ticks`, async () => {
        const p = await openPage(file);
        await set(p, '#ex_saddle', true);
        await set(p, '#slr_positive', true);
        const n = await note(p);
        assert.match(n, /Saddle anaesthesia present/);
        assert.match(n, /SLR:.*Positive/);
    });
}

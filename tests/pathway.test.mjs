// Checks the advice the back pain proforma gives, on the website and the SharePoint copy.
// Rules are the tool's own (BHH/GHH pathway, GIRFT CES pathway March 2026): cauda equina
// symptoms with acute or deteriorating timing, saddle anaesthesia on examination, or power of
// grade 3 or less anywhere = emergency MRI protocol; the same symptoms when stable = Spinal
// Assessment Clinic; fever over 37.8 C = senior review.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { openPage, closeBrowser, set, text } from './helpers.mjs';

after(closeBrowser);

const advice = async (p) => (await p.$eval('#proFormaAdviceTop', (el) => el.classList.contains('hidden'))) ? '' : text(p, '#proFormaAdviceTop');
const power = (p, grade) => p.click(`[data-group="power"] .neuro-btn[data-val="${grade}"] >> nth=0`);

for (const file of ['index.html', 'backpain-standalone.html']) {
    test(`${file}: loads with no script errors and no advice`, async () => {
        const p = await openPage(file);
        assert.deepEqual(p.errors, []);
        assert.equal(await advice(p), '');
    });

    test(`${file}: urinary symptoms that are acute or deteriorating trigger the emergency MRI protocol`, async () => {
        const p = await openPage(file);
        await set(p, '#ces_urine', true);
        await set(p, 'input[name="ces_duration"][value="emergency"]', true);
        const a = await advice(p);
        assert.match(a, /EMERGENCY MRI PROTOCOL/);
        assert.match(a, /within 4 hours/);
        assert.match(a, /CES Symptoms \(Acute\/Deteriorating\)/);
        assert.doesNotMatch(a, /SPINAL CLINIC \(Stable CES/);
    });

    test(`${file}: the same symptoms when stable go to the Spinal Assessment Clinic, not emergency MRI`, async () => {
        const p = await openPage(file);
        await set(p, '#ces_urine', true);
        await set(p, 'input[name="ces_duration"][value="clinic"]', true);
        const a = await advice(p);
        assert.match(a, /SPINAL CLINIC \(Stable CES Symptoms\)/);
        assert.doesNotMatch(a, /EMERGENCY MRI/);
    });

    test(`${file}: saddle anaesthesia on examination triggers emergency MRI on its own`, async () => {
        const p = await openPage(file);
        await set(p, '#ex_saddle', true);
        assert.match(await advice(p), /EMERGENCY MRI PROTOCOL[\s\S]*Saddle Anaesthesia/);
    });

    test(`${file}: power grade 3 triggers emergency MRI, grade 4 does not`, async () => {
        const p = await openPage(file);
        await power(p, 4);
        assert.doesNotMatch(await advice(p), /EMERGENCY MRI/);
        await power(p, 3);
        assert.match(await advice(p), /EMERGENCY MRI PROTOCOL[\s\S]*Severe Motor Deficit/);
    });

    test(`${file}: fever over 37.8 C asks for senior review; 37.8 does not`, async () => {
        const p = await openPage(file);
        await set(p, '#ex_temp', '37.8');
        assert.doesNotMatch(await advice(p), /FEVER/);
        await set(p, '#ex_temp', '37.9');
        assert.match(await advice(p), /FEVER \(>37\.8°C\)/);
    });

    test(`${file}: bilateral sciatica goes to Spinal Clinic, but not when emergency MRI is already advised`, async () => {
        const p = await openPage(file);
        await set(p, '#hx_sciatica', true);
        assert.match(await advice(p), /SPINAL CLINIC \(Bilateral Sciatica\)/);
        await set(p, '#ex_saddle', true);
        const a = await advice(p);
        assert.match(a, /EMERGENCY MRI/);
        assert.doesNotMatch(a, /SPINAL CLINIC/);
    });
}

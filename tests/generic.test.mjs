// The general (non-Trust) version at generic/index.html: same rules as the UHB proforma, with the
// local services replaced by the GIRFT pathway's wording (urgent 2-week MSK triage referral).
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { openPage, closeBrowser, set, text } from './helpers.mjs';

after(closeBrowser);

const advice = async (p) => (await p.$eval('#proFormaAdviceTop', (el) => el.classList.contains('hidden'))) ? '' : text(p, '#proFormaAdviceTop');
const power = (p, grade) => p.click(`[data-group="power"] .neuro-btn[data-val="${grade}"] >> nth=0`);

const file = 'generic/index.html';
{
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
        assert.doesNotMatch(a, /URGENT MSK \/ SPINAL REFERRAL \(CES/);
    });

    test(`${file}: the same symptoms when stable get an urgent MSK / spinal referral, not emergency MRI`, async () => {
        const p = await openPage(file);
        await set(p, '#ces_urine', true);
        await set(p, 'input[name="ces_duration"][value="clinic"]', true);
        const a = await advice(p);
        assert.match(a, /URGENT MSK \/ SPINAL REFERRAL \(CES symptoms over 2 weeks, now static\)/);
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

    test(`${file}: bilateral sciatica gets an urgent MSK / spinal referral, but not when emergency MRI is already advised`, async () => {
        const p = await openPage(file);
        await set(p, '#hx_sciatica', true);
        assert.match(await advice(p), /URGENT MSK \/ SPINAL REFERRAL \(Bilateral Sciatica\)/);
        await set(p, '#ex_saddle', true);
        const a = await advice(p);
        assert.match(a, /EMERGENCY MRI/);
        assert.doesNotMatch(a, /SPINAL REFERRAL/);
    });
}

test('generic/index.html names no Trust, hospital or local system', async () => {
    const { readFileSync } = await import('node:fs');
    const html = readFileSync(new URL('../generic/index.html', import.meta.url), 'utf8');
    assert.doesNotMatch(html, /\b(UHB|BHH|GHH|QEHB|Oceano|NORSE|Heartlands|Good Hope|Birmingham)\b/);
});

const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright');

(async () => {
    const { id } = JSON.parse(fs.readFileSync('/tmp/vw-capacity-fixture.json', 'utf8'));
    const url = 'http://127.0.0.1:8080/?p=' + id;
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 390, height: 900 } });
    await page.goto(url);
    const containers = page.locator('.vw-registration-container');
    assert.equal(await containers.count(), 2);
    const block = containers.first();
    const shortcode = containers.last();
    const guests = block.locator('[name=guests]');
    const status = block.getByRole('status');
    const button = block.locator('.vw-submit');
    assert.equal(await button.innerText(), 'Gruppe anmelden');
    assert.equal(await status.textContent(), '');
    assert.equal(await shortcode.getByText('2 Plätze verfügbar').count(), 0);

    await guests.selectOption('1');
    assert.equal(await status.textContent(), '');
    assert.equal(await button.innerText(), 'Gruppe anmelden');
    await guests.selectOption('2');
    assert.match(await status.innerText(), /Für deine Gruppe sind zu wenige Plätze frei/);
    assert.equal(await status.evaluate(el => getComputedStyle(el).borderLeftWidth), '4px');
    assert.equal(await button.innerText(), 'Auf Warteliste setzen');
    assert.equal(await shortcode.getByRole('status').textContent(), '');
    assert.equal(await shortcode.locator('.vw-submit').innerText(), 'Platz anfragen');
    await guests.selectOption('1');
    assert.equal(await status.textContent(), '');
    assert.equal(await button.innerText(), 'Gruppe anmelden');

    // Fill the last two places on the server while the initial form is still open.
    const fields = await block.locator('form').evaluate(form => Object.fromEntries(new FormData(form)));
    const filled = await page.request.post('http://127.0.0.1:8080/wp-admin/admin-post.php', {
        form: { ...fields, first_name: 'Test', last_name: 'Vertrauensperson', email: 'trusted@example.org', gdpr_consent: '1' },
    });
    assert.equal(new URL(filled.url()).searchParams.get('reg'), 'ok');
    assert.equal(await button.innerText(), 'Gruppe anmelden');
    await block.locator('[name=first_name]').fill('Test');
    await block.locator('[name=last_name]').fill('Gruppe');
    await block.locator('[name=email]').fill('capacity-browser@example.org');
    await block.locator('[name=gdpr_consent]').check();
    await Promise.all([page.waitForURL('**/*reg=waitlist*'), button.click()]);

    const noScript = await browser.newPage({ javaScriptEnabled: false });
    await noScript.goto(url);
    const full = noScript.locator('.vw-registration-container').first();
    const fullNotice = full.getByText('Diese Veranstaltung ist ausgebucht.', { exact: false });
    assert.equal(await fullNotice.isVisible(), true);
    assert.equal(await fullNotice.evaluate(el => getComputedStyle(el).borderLeftWidth), '4px');
    assert.equal(await full.locator('.vw-submit').innerText(), 'Auf Warteliste setzen');
    await browser.close();
    console.log('PASS: full and group capacity notices, independent forms, and fresh server capacity');
})().catch(error => { console.error(error); process.exit(1); });

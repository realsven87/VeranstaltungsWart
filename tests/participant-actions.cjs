const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright');

async function login(page, base, user, password) {
    await page.goto(base + '/wp-login.php');
    await page.locator('#user_login').fill(user);
    await page.locator('#user_pass').fill(password);
    await Promise.all([page.waitForURL('**/wp-admin/**'), page.locator('#wp-submit').click()]);
}

(async () => {
    const { event, first } = JSON.parse(fs.readFileSync('/tmp/vw-participant-actions.json', 'utf8'));
    const base = 'http://127.0.0.1:8080';
    const endpoint = base + '/wp-admin/admin-post.php';
    const update = { action: 'vw_update_reg_status', id: String(first), new_status: 'warteliste' };
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    await login(page, base, 'admin', 'test-only-password');
    const edit = base + '/wp-admin/post.php?post=' + event + '&action=edit';
    await page.goto(edit);
    await page.waitForFunction(() => window.wp?.data?.select('core/editor')?.getCurrentPostId() > 0);
    await page.evaluate(() => {
        if (wp.data.select('core/edit-post').isFeatureActive('welcomeGuide')) wp.data.dispatch('core/edit-post').toggleFeature('welcomeGuide');
    });

    const list = page.locator('#vw_event_registrations_v2');
    async function openParticipantList() {
        await page.waitForFunction(() =>
            document.querySelector('.edit-post-meta-boxes-main__presenter button[aria-expanded]') ||
            document.querySelector('#vw_event_registrations_v2')?.getClientRects().length
        );
        const collapsedPane = page.locator('.edit-post-meta-boxes-main__presenter button[aria-expanded="false"]');
        if (await collapsedPane.isVisible()) await collapsedPane.press('Enter');
        await list.waitFor();
        const collapsedList = list.locator('.handlediv[aria-expanded="false"]');
        if (await collapsedList.isVisible()) await collapsedList.click();
    }

    await openParticipantList();
    const rows = list.locator('tbody tr');
    const firstRow = rows.filter({ hasText: 'two@example.org' });
    const nextRow = rows.filter({ hasText: 'trusted@example.org' });
    const status = async row => (await row.locator('td').nth(3).innerText()).trim();
    const waitlist = row => row.getByRole('button', { name: 'Teilnehmer auf Warteliste setzen', exact: true });
    const cancel = row => row.getByRole('button', { name: 'Teilnehmer hat abgesagt', exact: true });

    assert.equal(await status(firstRow), 'Bestätigt');
    assert.equal((await page.request.get(endpoint, { params: update })).status(), 400);
    assert.equal((await page.request.post(endpoint, { form: update })).status(), 403);
    assert.equal(await waitlist(firstRow).evaluate(button => button.form.getAttribute('action')), endpoint);
    const author = await browser.newPage();
    await login(author, base, 'testauthor', 'test');
    assert.equal((await author.request.post(endpoint, { form: update })).status(), 403);

    await Promise.all([page.waitForURL('**/*status_updated=1*'), waitlist(firstRow).click()]);
    await openParticipantList();
    assert.equal(await status(firstRow), 'Warteliste');
    assert.equal(await status(nextRow), 'Bestätigt');
    assert.equal(await waitlist(firstRow).count(), 0);
    await Promise.all([page.waitForNavigation(), cancel(nextRow).click()]);
    assert.equal(new URL(page.url()).searchParams.get('status_updated'), '1');
    await openParticipantList();
    await nextRow.locator('td').nth(3).getByText('Storniert', { exact: true }).waitFor();
    assert.equal(await status(nextRow), 'Storniert');
    assert.equal(await status(firstRow), 'Bestätigt');
    assert.equal(await cancel(nextRow).count(), 0);
    assert.equal(await waitlist(nextRow).count(), 0);
    await browser.close();
    console.log('PASS: participant status buttons, nonce and permissions, cancellation, and waitlist promotion');
})().catch(error => { console.error(error); process.exit(1); });

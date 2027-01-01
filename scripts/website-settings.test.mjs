import assert from 'node:assert/strict';
import test from 'node:test';
import { readWebsiteContact, readWebsiteSettings } from '../src/lib/website-settings.ts';

test('validated settings strip metadata and require the caller publication state', () => {
 const row = { locale: 'ar', status: 'published', brand_name: 'Fixture', brand_copy: '', seo_title: '', seo_description: '' };
 assert.deepEqual(readWebsiteSettings({ ...row, actor_id: 'synthetic' }, 'published'), row);
 assert.equal(readWebsiteSettings(row, 'draft'), null);
 assert.equal(readWebsiteSettings({ ...row, locale: 'xx' }, 'published'), null);
 assert.equal(readWebsiteSettings({ ...row, seo_description: 'x'.repeat(321) }, 'published'), null);
});

test('both founder identities are valid and unsafe contact destinations fail', () => {
 const row = { locale: 'fa', status: 'draft', owner_key: 'ardalan', contact_key: 'email', label: 'Fixture',
  channel: 'email', destination: 'qa@example.invalid' };
 assert.deepEqual(readWebsiteContact(row, 'draft'), row);
 assert.deepEqual(readWebsiteContact({ ...row, owner_key: 'erfan' }, 'draft'), { ...row, owner_key: 'erfan' });
 for (const destination of ['javascript:alert(1)', 'https://user:pass@example.invalid', '//example.invalid', 'https://example.invalid\n']) {
  assert.equal(readWebsiteContact({ ...row, channel: 'social', destination }, 'draft'), null);
 }
 assert.equal(readWebsiteContact(row, 'published'), null);
 assert.ok(readWebsiteContact({ ...row, channel: 'phone', destination: '+12025550100' }, 'draft'));
});

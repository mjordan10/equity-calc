// Writes a Google Tag Manager container JSON (Admin > Import container > Merge) for one site.
// Usage: node make-gtm-container.js <container name> <GA4 measurement ID> <analytics.js path> <out.json>
const fs = require('fs');
const [NAME, GA4, SRC, OUT] = process.argv.slice(2);
if (!/^G-[A-Z0-9]+$/.test(GA4 || '')) throw new Error('GA4 measurement ID like G-ABC123');
const src = fs.readFileSync(SRC, 'utf8');
const KEYS = JSON.parse(src.match(/var KEYS = (\[[\s\S]*?\]);/)[1].replace(/'/g, '"'));
const EVENTS = JSON.parse(src.match(/var EVENTS = (\[[\s\S]*?\]);/)[1].replace(/'/g, '"'));
for (const m of src.matchAll(/send(?:Once)?\((?:'[^']*'(?: \+ [^,]+)?, )?'([a-z_]+)'/g)) if (!EVENTS.includes(m[1])) throw new Error('event not in EVENTS: ' + m[1]);
const PAGE_KEYS = ['site_name', 'page_type', 'calculator_name'];
if (KEYS.length + 4 > 25) throw new Error('too many parameters');
const ids = { accountId: '0', containerId: '0' };
const T = (key, value) => ({ type: 'TEMPLATE', key, value });
const row = (p, v) => ({ type: 'MAP', map: [T('parameter', p), T('parameterValue', v)] });
let n = 1;
const dlvVar = k => ({ ...ids, variableId: String(n++), name: `DLV - ${k}`, type: 'v',
  parameter: [{ type: 'INTEGER', key: 'dataLayerVersion', value: '2' }, { type: 'BOOLEAN', key: 'setDefaultValue', value: 'false' }, T('name', k)] });
const variable = [...new Set([...PAGE_KEYS, 'content_group', ...KEYS])].map(dlvVar);
variable.push({ ...ids, variableId: String(n++), name: 'GA4 measurement ID', type: 'c', parameter: [T('value', GA4)] });
const regex = '^(' + EVENTS.join('|') + ')$';
const trigger = [{ ...ids, triggerId: String(n++), name: 'Event - site activity', type: 'CUSTOM_EVENT',
  customEventFilter: [{ type: 'MATCH_REGEX', parameter: [T('arg0', '{{_event}}'), T('arg1', regex)] }] }];
const INIT_ALL_PAGES = '2147479573';
const ALL_PAGES = '2147479553'; // built-in "All Pages" (page view) trigger
// The Google tag's own page_view would not carry the page facts, so it is turned off and page_view is sent by an
// event tag with them. Every event tag also sends the page facts, so any report can be split by page type.
const FACTS = ['content_group', ...PAGE_KEYS];
const tag = [
  { ...ids, tagId: String(n++), name: `Google tag - GA4 (${NAME})`, type: 'googtag',
    parameter: [T('tagId', '{{GA4 measurement ID}}'),
      { type: 'LIST', key: 'configSettingsTable', list: [row('send_page_view', 'false'), ...FACTS.map(k => row(k, `{{DLV - ${k}}}`))] }],
    firingTriggerId: [INIT_ALL_PAGES], tagFiringOption: 'ONCE_PER_EVENT' },
  { ...ids, tagId: String(n++), name: 'GA4 event - page_view', type: 'gaawe',
    parameter: [T('eventName', 'page_view'), T('measurementIdOverride', '{{GA4 measurement ID}}'),
      { type: 'BOOLEAN', key: 'sendEcommerceData', value: 'false' },
      { type: 'LIST', key: 'eventSettingsTable', list: FACTS.map(k => row(k, `{{DLV - ${k}}}`)) }],
    firingTriggerId: [ALL_PAGES], tagFiringOption: 'ONCE_PER_EVENT' },
  { ...ids, tagId: String(n++), name: 'GA4 event - site activity', type: 'gaawe',
    parameter: [T('eventName', '{{Event}}'), T('measurementIdOverride', '{{GA4 measurement ID}}'),
      { type: 'BOOLEAN', key: 'sendEcommerceData', value: 'false' },
      { type: 'LIST', key: 'eventSettingsTable', list: [...FACTS, ...KEYS].map(k => row(k, `{{DLV - ${k}}}`)) }],
    firingTriggerId: [trigger[0].triggerId], tagFiringOption: 'ONCE_PER_EVENT' },
];
const out = { exportFormatVersion: 2, exportTime: new Date().toISOString().replace('T', ' ').slice(0, 19),
  containerVersion: { ...ids, containerVersionId: '0', container: { ...ids, name: NAME, usageContext: ['WEB'] }, tag, trigger, variable,
    builtInVariable: [['EVENT', 'Event'], ['PAGE_URL', 'Page URL'], ['PAGE_HOSTNAME', 'Page Hostname'], ['PAGE_PATH', 'Page Path'], ['REFERRER', 'Referrer']]
      .map(([type, name]) => ({ ...ids, type, name })) } };
fs.writeFileSync(OUT, JSON.stringify(out, null, 2) + '\n');
console.log(`${OUT}: events ${EVENTS.join(',')}; ${KEYS.length} params`);

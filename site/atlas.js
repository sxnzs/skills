const byId = id => document.getElementById(id);
const skills = JSON.parse(byId('catalog').textContent);
const dialog = byId('dialog');
const content = byId('content');
const install = 'npx skills@latest add sxnzs/skills';
const number = n => String(n).padStart(2, '0');
const title = slug => slug.split('-').map(s => s === 'api' ? 'API' : s[0].toUpperCase() + s.slice(1)).join(' ');
let current = 0;

// Fixed celestial coordinates keep labels apart on small screens. The drawing
// and the accessible links share the same 750 × 700 coordinate system.
const sites = [[218,161], [412,97], [595,184], [534,290], [650,395], [540,530],
  [360,575], [194,505], [87,359], [225,322], [359,204]];
const sky = document.querySelector('.sky');
const canvas = sky.querySelector('canvas');
const ctx = canvas.getContext('2d');
ctx.scale(2, 2);
function chart() {
  let seed = 151;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  function line(x, y, u, v, color) {
    ctx.strokeStyle = color;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(u, v); ctx.stroke();
  }
  function dot(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.translate(375, 350);
  const brass = '#e7c27d66', faint = '#9dbeb940';
  for (let n = 0; n < 2700; n++) {
    const x = random() * 750 - 375, y = random() * 700 - 350;
    if (Math.hypot(x, y) > 323) continue;
    const r = random() ** 5 * 1.05 + .32;
    ctx.globalAlpha = random() * .6 + .17;
    dot(x, y, r, n % 4 ? '#dae9e6' : '#ffd093');
    if (n % 47 === 0) {
      line(x - 3, y, x + 3, y, '#ffe6bc'); line(x, y - 4, x, y + 4, '#ffe6bc');
    }
  }
  ctx.globalAlpha = 1;
  for (const radius of [117, 175, 247, 304, 312, 326, 331]) {
    ctx.setLineDash(radius === 117 || radius === 304 ? [2, 5] : []);
    ctx.strokeStyle = radius >= 312 ? brass : faint;
    ctx.beginPath(); ctx.arc(0, 0, radius, 0, 2 * Math.PI); ctx.stroke();
  }
  for (let i = 0; i < 360; i++) {
    line(0, -326, 0, i % 15 === 0 ? -312 : i % 5 === 0 ? -316 : -321, brass);
    if (i % 30 === 0) {
      line(0, -305, 0, -118, '#99aaa523');
      dot(0, -331, 2.3, '#eac78b');
    }
    ctx.rotate(Math.PI / 180);
  }
  for (let i = 0; i < 3; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.strokeStyle = faint;
    ctx.beginPath(); ctx.ellipse(0, 0, 311, 118, .38, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.rotate(-Math.PI);
  ctx.translate(-375, -350);
  for (const [x, y] of sites) {
    // Each cluster has a primary star and two short chains of satellites.
    for (const direction of [-1, 1]) {
      let a = x, b = y;
      for (let i = 0; i < 3; i++) {
        const u = a + direction * (15 + random() * 27), v = Math.min(y + 7, b + random() * 58 - 33);
        if (Math.hypot(u - 375, v - 350) > 301) break;
        line(a, b, u, v, '#bad3d27a');
        dot(u, v, 1.35 + random() * 1.3, '#d8e5e2');
        a = u; b = v;
      }
    }
  }
}
chart();

for (const [i, skill] of skills.entries()) {
  const link = document.createElement('a');
  link.href = `?skill=${skill.name}`;
  link.textContent = title(skill.name);
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    select(i);
  });
  link.dataset.number = number(i + 1);
  link.dataset.bucket = skill.bucket;
  if (sites[i]) {
    link.style.left = `${sites[i][0] / 7.5}%`;
    link.style.top = `${sites[i][1] / 7}%`;
  }
  byId('stars').append(link);
}

function select(i, push = true) {
  current = (i + skills.length) % skills.length;
  const skill = skills[current];
  if (push && location.search !== `?skill=${skill.name}`) history.pushState(null, '', `?skill=${skill.name}`);
  [...byId('stars').children].forEach((link, j) => {
    link.setAttribute('aria-current', String(j === current));
  });
  document.title = `${title(skill.name)} · Skill Atlas — Santiago Sainz`;
  byId('category').textContent = skill.bucket;
  byId('invocation').hidden = !skill.explicit;
  byId('name').classList.toggle('long', skill.name.length > 12);
  byId('name').textContent = title(skill.name);
  const summary = skill.description.split('. ').slice(0, 2).join('. ');
  byId('description').textContent = summary.endsWith('.') ? summary : `${summary}.`;
  byId('prompt').textContent = `“${skill.prompt}”`;
  byId('command').textContent = `${install} --skill ${skill.name}`;
  byId('guide').href = `https://github.com/sxnzs/skills/blob/main/docs/${skill.bucket}/${skill.name}.md`;
  byId('position').textContent = `${number(current + 1)} / ${number(skills.length)}`;
  if (sky.hidden) byId('stars').children[current].scrollIntoView({ block: 'nearest' });
}
function fromUrl() {
  const name = new URLSearchParams(location.search).get('skill');
  select(Math.max(0, skills.findIndex(s => s.name === name)), false);
}
function listMode(list) {
  sky.hidden = list;
  byId('index').hidden = !list;
  (list ? byId('index') : sky).append(byId('stars'));
  byId('stars').setAttribute('aria-label', list ? 'Skill list' : 'Skill map');
  byId('map').setAttribute('aria-pressed', String(!list));
  byId('list-view').setAttribute('aria-pressed', String(list));
}
if (skills.length > sites.length) {
  listMode(true);
  document.querySelector('.switch').hidden = true;
}
fromUrl();
window.addEventListener('popstate', () => { dialog.close(); fromUrl(); });
byId('map').onclick = () => listMode(false);
byId('list-view').onclick = () => listMode(true);
byId('previous').onclick = () => select(current - 1);
byId('next').onclick = () => select(current + 1);
window.addEventListener('keydown', event => {
  if (dialog.open || event.altKey || event.metaKey || event.ctrlKey) return;
  if (!['ArrowRight', 'ArrowLeft'].includes(event.key)) return;
  select(current + (event.key === 'ArrowRight' ? 1 : -1));
  if (event.target.matches('#stars a')) byId('stars').children[current].focus();
});

let timer;
async function copy(element) {
  try {
    await navigator.clipboard.writeText(element.textContent);
    byId('toast').textContent = 'Copied to clipboard';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(element);
    window.getSelection().removeAllRanges(); window.getSelection().addRange(range);
    byId('toast').textContent = 'Selected — copy with Ctrl+C or ⌘C';
  }
  (dialog.open ? dialog : document.body).append(byId('toast'));
  clearTimeout(timer);
  timer = setTimeout(() => { byId('toast').textContent = ''; }, 2000);
}
byId('copy-one').onclick = () => copy(byId('command'));
byId('dismiss').onclick = () => dialog.close();
function openDialog(name) {
  byId('dialog-title').textContent = name;
  content.replaceChildren();
  dialog.showModal();
  dialog.scrollTop = 0;
}
function add(parent, tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  parent.append(el);
  return el;
}
byId('read').onclick = async () => {
  const skill = skills[current];
  openDialog(`${title(skill.name)} / SKILL.md`);
  const folder = `skills/${skill.name}/`;
  const links = add(content, 'div', '');
  links.className = 'links';
  add(links, 'a', 'Raw file ↗').href = folder + 'SKILL.md';
  const pre = add(content, 'pre', 'Loading…');
  if (skill.files.length) {
    add(content, 'h3', 'Companion files');
    for (const file of skill.files) add(content, 'a', file.name).href = folder + file.name;
  }
  try {
    const response = await fetch(folder + 'SKILL.md');
    if (!response.ok) throw new Error();
    pre.textContent = await response.text();
    add(links, 'button', 'Copy Markdown').onclick = () => copy(pre);
  } catch { pre.textContent = 'Preview unavailable. Open the raw file above.'; }
};
byId('install-all').onclick = () => {
  openDialog('Install the collection');
  add(content, 'p', `Choose one method for the ${skills.length} skills to avoid duplicate installs.`);
  for (const [name, command] of [
    ['skills.sh · choose your agents', `${install} --skill '*'`],
    ['Claude Code', 'claude plugin marketplace add sxnzs/skills\nclaude plugin install sxnzs-skills@sxnzs'],
    ['Codex', 'codex plugin marketplace add sxnzs/skills\ncodex plugin add sxnzs-skills@sxnzs'],
  ]) {
    add(content, 'h3', name);
    const row = add(content, 'div', '');
    row.className = 'install-line';
    const code = add(row, 'code', command);
    add(row, 'button', 'Copy').onclick = () => copy(code);
  }
  add(content, 'a', 'Manual installation for agents ↗').href = 'skill.md';
};

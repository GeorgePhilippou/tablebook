'use strict';

const app = document.querySelector('#app');
const dialog = document.querySelector('#dialog');
const dialogContent = document.querySelector('#dialog-content');
const toast = document.querySelector('#toast');
const storageKey = 'tablebook.v1';
const importUrl = document.querySelector('meta[name="tablebook-import-url"]')?.content || './api/import';
let storageAvailable = true;
let storage = {};
try {
  storage = JSON.parse(localStorage.getItem(storageKey) || '{}') || {};
} catch {
  storageAvailable = false;
}
let recipes = Array.isArray(storage.recipes) ? storage.recipes.map(recipe => {
  const updated = starters.find(starter => starter.id === recipe.id && starter.steps?.length);
  return updated && !recipe.steps?.length ? structuredClone(updated) : recipe;
}) : structuredClone(starters);
let checked = storage.checked || {};
let filter = 'All recipes';
let query = '';
let currentRecipe;
let stepIndex = 0;
let wakeLock;
let cooking = false;
let timerEnd = 0;
let toastTimeout;
let installPrompt;

const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);

function webUrl(value) {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
}

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ recipes, checked }));
    storageAvailable = true;
  } catch {
    storageAvailable = false;
  }
  return storageAvailable;
}

function notify(message) {
  clearTimeout(toastTimeout);
  toast.textContent = message;
  toast.hidden = false;
  toastTimeout = setTimeout(() => { toast.hidden = true; }, 4500);
}

function showDialog(content) {
  dialogContent.innerHTML = content;
  if (!dialog.open) dialog.showModal();
  else dialogContent.querySelector('input, textarea, button')?.focus();
}

function draft(recipe) {
  return !recipe.steps?.length;
}

const coverStyles = [
  { file: 'seafood', label: 'Seafood illustration', matches: /\b(fish|seafood|salmon|cod|tuna|trout|prawns?|shrimp|crabs?|lobster|mussels?|sardines?|scallops?|haddock|halibut|tilapia)\b/i },
  { file: 'roasting', label: 'Meat and poultry illustration', matches: /\b(meat|poultry|chicken|turkey|lamb|beef|pork|steak|sausages?|bacon|ham|meatballs?|venison|duck)\b/i },
  { file: 'baking', label: 'Baking illustration', matches: /\b(baking|breads?|cakes?|cheesecake|cookies?|muffins?|biscuits?|brownies?|scones?|pastry|desserts?|puddings?|sweet|tarts?|pie)\b/i },
  { file: 'garden', label: 'Vegetable illustration', matches: /\b(vegetables?|vegetarian|vegan|salads?|lentils?|aubergines?|eggplants?|cauliflower|courgettes?|zucchini|broccoli|beans?|carrots?|mushrooms?|chickpeas?)\b/i }
];
const pantryCover = { file: 'pantry', label: 'Cookbook illustration' };
const publishedCovers = new Map();
let coverCheckTime = 0;

function builtInCover(recipe) {
  const cover = coverStyles.find(style => style.matches.test(recipe.title)) ||
    coverStyles.find(style => style.matches.test(recipe.category)) || pantryCover;
  return { src: `assets/cover-${cover.file}.jpg`, alt: cover.label };
}

function recipeCoverKey(sourceUrl) {
  const source = webUrl(sourceUrl);
  if (!source) return '';
  const url = new URL(source);
  url.hash = '';
  url.hostname = url.hostname.replace(/^www\./, '');
  url.pathname = url.pathname.replace(/\/+$/, '') || '/';
  for (const key of [...url.searchParams.keys()]) {
    if (/^(utm_|fbclid$|gclid$)/i.test(key)) url.searchParams.delete(key);
  }
  url.searchParams.sort();
  return url.href;
}

function art(recipe, className) {
  const key = recipeCoverKey(recipe.sourceUrl);
  const fallback = builtInCover(recipe);
  const cover = recipe.image ? { src: recipe.image, alt: recipe.imageAlt } : publishedCovers.get(key) || fallback;
  const live = !recipe.image && key ? ` data-cover-key="${escape(key)}" data-cover-fallback="${fallback.src}" data-cover-fallback-alt="${fallback.alt}"` : '';
  return `<div class="${className}"><img src="${escape(cover.src)}" alt="${escape(cover.alt)}"${live}></div>`;
}

async function refreshPublishedCovers() {
  if (document.hidden || Date.now() - coverCheckTime < 60000) return;
  coverCheckTime = Date.now();
  try {
    const response = await fetch('./covers.json', { cache: 'no-cache', signal: AbortSignal.timeout(6000) });
    if (!response.ok) return;
    const covers = await response.json();
    if (!Array.isArray(covers)) return;
    publishedCovers.clear();
    for (const cover of covers) {
      const key = recipeCoverKey(cover?.sourceUrl);
      if (key && typeof cover.image === 'string' && /^assets\/custom-cover-[a-z0-9-]+\.jpg$/.test(cover.image)) {
        publishedCovers.set(key, { src: cover.image, alt: String(cover.alt || 'Custom recipe illustration').slice(0, 180) });
      }
    }
    document.querySelectorAll('img[data-cover-key]').forEach(image => {
      const { coverKey, coverFallback, coverFallbackAlt } = image.dataset;
      const cover = publishedCovers.get(coverKey) || { src: coverFallback, alt: coverFallbackAlt };
      if (image.getAttribute('src') !== cover.src) image.src = cover.src;
      image.alt = cover.alt;
    });
  } catch {
    // The existing cover stays visible when offline or the catalogue cannot load.
  }
}

function card(recipe) {
  return `<a class="card" href="#${escape(recipe.id)}">
    ${art(recipe, 'card-art')}
    <div class="card-copy">
      <div class="eyebrow">${escape(recipe.category || 'Recipe')}</div>
      <h2>${escape(recipe.title)}</h2>
      <p>${escape(recipe.description || recipe.sourceName || '')}</p>
      <div class="card-meta">
        ${draft(recipe) ? '<span>Saved link · Recipe pending</span>' : [
          recipe.time && `<span>${escape(recipe.time)}</span>`,
          recipe.servings && `<span>Serves ${escape(recipe.servings)}</span>`
        ].filter(Boolean).join('') || '<span>View recipe</span>'}
        <span class="card-arrow" aria-hidden="true">›</span>
      </div>
    </div>
  </a>`;
}

function renderCollection() {
  const matches = recipes.filter(recipe => {
    const inFilter = filter === 'All recipes' || (filter === 'Ready to cook' && !draft(recipe)) ||
      (filter === 'Saved links' && draft(recipe));
    return inFilter && [recipe.title, recipe.description, recipe.category, recipe.sourceName]
      .some(value => value?.toLowerCase().includes(query.trim().toLowerCase()));
  });
  document.querySelector('#collection').innerHTML = matches.map(card).join('') ||
    '<p class="empty">No recipes match this view.</p>';
}

function home() {
  app.innerHTML = `<section class="intro">
    <div><h1>My cookbook</h1>
    <p>${recipes.length} saved ${recipes.length === 1 ? 'recipe' : 'recipes'}</p></div>
    ${window.matchMedia('(display-mode: standalone)').matches || navigator.standalone ? '' :
      '<button class="button button-outline" data-action="install">Install on your phone</button>'}
  </section>
  <div class="toolbar">
    <div class="filters" aria-label="Filter recipes">
      ${['All recipes', 'Ready to cook', 'Saved links'].map(name =>
        `<button class="pill" data-action="filter" data-filter="${name}" aria-pressed="${filter === name}">${name}</button>`
      ).join('')}
    </div>
    <input class="search" id="search" type="search" aria-label="Search recipes" placeholder="Search recipes" value="${escape(query)}">
  </div>
  <div class="collection" id="collection"></div>`;
  renderCollection();
}

function recipePage(recipe) {
  const source = webUrl(recipe.sourceUrl);
  const alternate = webUrl(recipe.alternateUrl);
  const list = checked[recipe.id] || [];
  const ingredientMarkup = recipe.ingredients?.map((group, groupIndex) => `<section class="group">
    <h3>${escape(group.name)}</h3>
    ${group.items.map((item, index) => {
      const key = `${groupIndex}-${index}`;
      return `<label class="ingredient"><input type="checkbox" data-ingredient="${key}" ${list.includes(key) ? 'checked' : ''}><span>${escape(item)}</span></label>`;
    }).join('')}
  </section>`).join('');
  app.innerHTML = `<a class="back" href="#">← My cookbook</a>
    <div class="detail-header">
      <div class="detail-copy">
        <div class="eyebrow">${escape(recipe.category || 'Recipe')}</div>
        <h1>${escape(recipe.title)}</h1>
        <p>${escape(recipe.description)}</p>
        <div class="meta">
          ${draft(recipe) ? '<span>Recipe pending</span>' : [
            recipe.time && `<span>${escape(recipe.time)}</span>`,
            recipe.servings && `<span>Serves ${escape(recipe.servings)}</span>`
          ].filter(Boolean).join('')}
        </div>
        <div class="recipe-actions">
          ${draft(recipe) ? `<button class="button" data-action="format">Format with ChatGPT</button>
            <button class="button button-outline" data-action="import" data-target="${escape(recipe.id)}">Import recipe</button>`
            : '<button class="button" data-action="cook">Start cooking</button><button class="button button-outline" data-action="edit">Edit recipe</button>'}
        </div>
      </div>
      ${art(recipe, 'detail-art')}
    </div>
    ${draft(recipe)
      ? `<section class="panel draft-panel"><h2>Recipe details</h2><p>${escape(recipe.draftNote || 'This link is saved. Format it with ChatGPT and import the result, or enter the recipe yourself.')}</p>
          <div class="recipe-actions"><button class="button button-outline" data-action="edit">Enter details by hand</button></div></section>`
      : `<nav class="recipe-jumps" aria-label="Recipe sections">
        <button class="text-button" data-action="jump" data-target="ingredients">Ingredients</button>
        <button class="text-button" data-action="jump" data-target="method">Method</button>
      </nav><div class="recipe-columns" id="recipe-content">
        <section class="panel" id="ingredients" tabindex="-1"><h2>Ingredients</h2>
        ${recipe.quantityNote ? `<p class="quantity-note">${escape(recipe.quantityNote)}</p>` : ''}
        ${ingredientMarkup}<button class="text-button" data-action="reset">Reset checklist</button></section>
        <section class="panel" id="method" tabindex="-1"><h2>Method</h2><ol class="method">
        ${recipe.steps.map((step, index) => `<li class="step"><span class="step-number" aria-hidden="true">${index + 1}</span><div><h3>${escape(step.title)}</h3><p>${escape(step.text)}</p>${step.cue ? `<span class="cue">${escape(step.cue)}</span>` : ''}</div></li>`).join('')}
        </ol></section>
      </div>`}
    <div class="source">
      ${source ? `<a href="${escape(source)}" target="_blank" rel="noopener noreferrer">${escape(recipe.sourceName || 'Original recipe')} ↗</a>` : ''}
      ${alternate ? `<a href="${escape(alternate)}" target="_blank" rel="noopener noreferrer">${escape(recipe.alternateName || 'Alternate source')} ↗</a>` : ''}
      ${source && !draft(recipe) && !recipe.image ? '<button class="text-button" data-action="request-illustration">Request an illustration</button>' : ''}
    </div>`;
}

function renderRoute() {
  currentRecipe = recipes.find(recipe => recipe.id === location.hash.slice(1));
  document.title = currentRecipe ? `${currentRecipe.title} · Table Book` : 'Table Book by Tracy Darlington';
  if (currentRecipe) recipePage(currentRecipe);
  else home();
}

function openRecipe(recipe, replaceId) {
  const existing = recipes.findIndex(item => item.id === replaceId);
  if (existing < 0) recipes = [recipe, ...recipes];
  else recipes = recipes.map(item => item.id === replaceId ? recipe : item);
  if (replaceId) delete checked[replaceId];
  const saved = save();
  dialog.close();
  if (location.hash === `#${recipe.id}`) renderRoute();
  else location.hash = recipe.id;
  notify(saved ? 'Recipe saved.' : 'Saved for this session. Browser storage is unavailable.');
}

function addDialog() {
  showDialog(`<h2 id="dialog-title">Add a recipe</h2>
    <p>Paste a recipe website link to preview the ingredients, steps and illustrated cover.</p>
    <form id="link-form">
      <label class="field">Recipe link <input type="url" name="url" required placeholder="https://…" maxlength="2000" inputmode="url" autocomplete="off"></label>
      <div class="form-actions"><button class="button" value="fetch">Import from link</button>
      <button class="button button-outline" value="save">Save link for later</button></div>
      <div class="form-error" role="status"></div>
    </form>
    <div class="secondary-actions"><button class="text-button" data-action="manual" type="button">Write a recipe</button>
    <button class="text-button" data-action="import" type="button">Paste a formatted recipe</button></div>`);
}

function previewImport(recipe) {
  const itemCount = recipe.ingredients.reduce((count, group) => count + group.items.length, 0);
  showDialog(`<h2 id="dialog-title">Review recipe</h2>
    ${art(recipe, 'import-cover')}
    <div class="import-preview">
      <p class="eyebrow">${escape(recipe.sourceName)}</p>
      <h3>${escape(recipe.title)}</h3>
      <p>${itemCount} ingredients · ${recipe.steps.length} steps${recipe.time ? ' · ' + escape(recipe.time) : ''}</p>
      <details>
        <summary>Preview ingredients and method</summary>
        ${recipe.ingredients.map(group => `<h4>${escape(group.name)}</h4><ul>${group.items.map(item => `<li>${escape(item)}</li>`).join('')}</ul>`).join('')}
        <h4>Method</h4>
        <ol>${recipe.steps.map(step => `<li>${escape(step.text)}</li>`).join('')}</ol>
      </details>
    </div>
    <label class="field">Use your own cover photo (optional) <input id="import-photo" type="file" accept="image/*"></label>
    <div class="form-error" id="import-error" role="status"></div>
    <div class="form-actions"><button class="button" data-action="confirm-import">Add to cookbook</button>
    <button class="button button-outline" data-action="add">Use another link</button></div>`);
}

let pendingImport;

async function addCoverPhoto(recipe, file) {
  if (!file?.size) return recipe;
  if (file.size > 20 * 1024 * 1024) throw new Error('Choose a photo under 20 MB.');
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const ratio = Math.min(1, 960 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
    const context = canvas.getContext('2d', { alpha: false });
    context.fillStyle = '#fffdf8';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const cover = canvas.toDataURL('image/jpeg', 0.75);
    return { ...recipe, image: cover, imageAlt: `Photo of ${recipe.title}` };
  } catch {
    throw new Error('That photo could not be opened. Try a JPEG or PNG.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

function existingRecipe(url) {
  return recipes.find(recipe => recipe.sourceUrl === url || recipe.alternateUrl === url);
}

async function submitLink(form, data, saveOnly) {
  const url = webUrl(data.url.trim());
  if (!url) throw new Error('Enter a valid website link starting with https:// or http://.');
  const existing = existingRecipe(url);
  if (existing && (!draft(existing) || saveOnly)) {
    dialog.close();
    location.hash = existing.id;
    notify('This link is already in your cookbook.');
    return;
  }
  if (saveOnly) {
    const host = new URL(url).hostname.replace(/^www\./, '');
    openRecipe({ id: newId(), title: `Recipe from ${host}`, sourceUrl: url, sourceName: host });
    return;
  }
  if (location.protocol === 'file:') {
    throw new Error('Open the hosted version of Tablebook to import a link automatically.');
  }
  const status = form.querySelector('.form-error');
  const controls = Array.from(form.elements);
  controls.forEach(control => { control.disabled = true; });
  status.textContent = 'Reading the recipe…';
  try {
    const response = await fetch(importUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
      credentials: 'same-origin',
      signal: AbortSignal.timeout(12000)
    });
    if (!dialog.open || !form.isConnected) return;
    if (!response.headers.get('Content-Type')?.includes('application/json')) {
      throw new Error('Automatic import is unavailable here. You can still save the link.');
    }
    const result = await response.json();
    if (!dialog.open || !form.isConnected) return;
    if (!response.ok) throw new Error(result.error || 'The recipe could not be imported.');
    const previous = existing || existingRecipe(result.sourceUrl);
    if (previous && !draft(previous)) {
      dialog.close();
      location.hash = previous.id;
      notify('This recipe is already in your cookbook.');
      return;
    }
    pendingImport = { recipe: readRecipe(result, previous), replaceId: previous?.id };
    previewImport(pendingImport.recipe);
  } catch (error) {
    if (error.name === 'TimeoutError' || error instanceof TypeError) {
      throw new Error('Could not reach the recipe importer. Try again online or save the link for later.');
    }
    throw error;
  } finally {
    controls.forEach(control => { control.disabled = false; });
  }
}

function formatRequest(recipe) {
  return `Please read this recipe for my Tablebook cookbook:
${recipe.sourceUrl}
${recipe.alternateUrl ? 'Alternate source: ' + recipe.alternateUrl + '\n' : ''}
Extract the recipe only. Keep the original quantities, timings, temperatures and serving size. Rewrite steps in short, clear language. If the source is inaccessible or details are missing, tell me what you need and don't guess. Otherwise return only this JSON structure, with no prose:
{"title":"","description":"","category":"","time":"","servings":"","sourceName":"","sourceUrl":"","ingredients":[{"name":"Main","items":["quantity and ingredient"]}],"steps":[{"title":"","text":"","minutes":0,"cue":""}]}
Use whole minutes only for useful timer steps. Use an empty string for unknown optional metadata.`;
}

function formatDialog() {
  showDialog(`<h2 id="dialog-title">Format with ChatGPT</h2>
    <ol><li>Copy the request and paste it into ChatGPT.</li><li>Copy the formatted recipe back here to import it.</li></ol>
    <label class="field">Request to copy <textarea id="format-request" rows="6" readonly>${escape(formatRequest(currentRecipe))}</textarea></label>
    <div class="form-actions"><button class="button" data-action="copy">Copy request</button>
      <a class="button button-outline" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">Open ChatGPT ↗</a>
      <button class="button button-outline" data-action="import" data-target="${escape(currentRecipe.id)}">Import recipe</button>
    </div>`);
}

function illustrationDialog(recipe) {
  const message = `Table Book cover request\n${recipe.title}\n${webUrl(recipe.sourceUrl)}`;
  showDialog(`<h2 id="dialog-title">Request an illustration</h2>
    <p>Send this recipe link to the person who makes your covers. A published cover will appear on your recipe when you next open Table Book online.</p>
    <label class="field">Request to share <textarea id="illustration-request" rows="4" readonly>${escape(message)}</textarea></label>
    <div class="form-actions">
      ${navigator.share ? '<button class="button" data-action="share-illustration">Share request</button>' : ''}
      <button class="button button-outline" data-action="copy" data-target="illustration-request">Copy request</button>
    </div>`);
}

function importDialog(target = '') {
  showDialog(`<h2 id="dialog-title">Import a recipe</h2>
    <p>Paste the formatted recipe from ChatGPT. You can paste the whole JSON code block.</p>
    <form id="import-form" data-target="${escape(target)}">
      <label class="field">Formatted recipe <textarea name="recipe" rows="9" required placeholder='{"title":"…","ingredients":[…],"steps":[…]}'></textarea></label>
      <div class="form-actions"><button class="button">Save recipe</button></div>
      <div class="form-error" role="alert"></div>
    </form>`);
}

function editDialog(recipe) {
  const ingredientText = recipe?.ingredients?.map(group => [`# ${group.name}`, ...group.items].join('\n')).join('\n\n');
  const method = recipe?.steps?.map(step => `${step.title} | ${step.text}`).join('\n');
  showDialog(`<h2 id="dialog-title">${recipe ? 'Edit recipe' : 'Write a recipe'}</h2>
    <form id="edit-form" data-target="${escape(recipe?.id)}">
      <label class="field">Recipe name <input name="title" required maxlength="160" value="${escape(recipe?.title)}"></label>
      <label class="field">Short description <input name="description" maxlength="300" value="${escape(recipe?.description)}"></label>
      <label class="field">Category <input name="category" maxlength="50" value="${escape(recipe?.category)}"></label>
      <label class="field">${recipe?.image ? 'Replace cover photo' : 'Cover photo'} (optional) <input type="file" name="photo" accept="image/*"></label>
      <label class="field">Total time <input name="time" maxlength="50" placeholder="e.g. 40 min" value="${escape(recipe?.time)}"></label>
      <label class="field">Serves <input name="servings" maxlength="30" value="${escape(recipe?.servings)}"></label>
      <label class="field">Ingredients, one per line <textarea name="ingredients" rows="5" required placeholder="# Sauce&#10;2 tbsp olive oil">${escape(ingredientText)}</textarea></label>
      <p>Start a line with # to add an ingredient group.</p>
      <label class="field">Cooking steps, one per line <textarea name="steps" rows="6" required placeholder="Make the sauce | Gently heat the oil…">${escape(method)}</textarea></label>
      <p>Use a vertical bar between a short step title and its instructions.</p>
      <div class="form-actions"><button class="button">Save recipe</button></div>
      <div class="form-error" role="alert"></div>
    </form>`);
}

function newId() {
  return globalThis.crypto?.randomUUID?.() || `recipe-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function readRecipe(value, base = {}) {
  const clean = (entry, length = 500) => typeof entry === 'string' ? entry.trim().slice(0, length) : '';
  if (!value || typeof value !== 'object') throw new Error('Paste a single formatted recipe.');
  const title = clean(value.title, 160);
  const ingredients = Array.isArray(value.ingredients) ? value.ingredients.slice(0, 40).map(group => ({
    name: clean(group?.name, 100) || 'Ingredients',
    items: Array.isArray(group?.items) ? group.items.slice(0, 100).map(item => clean(item)).filter(Boolean) : []
  })).filter(group => group.items.length) : [];
  const steps = Array.isArray(value.steps) ? value.steps.slice(0, 100).map(step => ({
    title: clean(step?.title, 140),
    text: clean(step?.text, 3000),
    cue: clean(step?.cue, 120),
    minutes: Number.isInteger(step?.minutes) && step.minutes > 0 && step.minutes <= 720 ? step.minutes : undefined
  })).filter(step => step.text).map((step, index) => ({ ...step, title: step.title || `Step ${index + 1}` })) : [];
  if (!title || !ingredients.length || !steps.length) {
    throw new Error('The recipe needs a title, at least one ingredient and at least one cooking step.');
  }
  return {
    ...base,
    id: base.id || newId(),
    title,
    description: clean(value.description, 300),
    category: clean(value.category, 50) || 'Recipe',
    time: clean(value.time, 50),
    servings: clean(value.servings, 30),
    sourceName: base.sourceName || clean(value.sourceName, 100),
    sourceUrl: base.sourceUrl || webUrl(value.sourceUrl),
    ingredients,
    steps
  };
}

function manualRecipe(data, base) {
  const ingredients = [{ name: 'Main', items: [] }];
  for (const line of data.ingredients.split('\n').map(line => line.trim()).filter(Boolean)) {
    if (line.startsWith('#')) ingredients.push({ name: line.replace(/^#+\s*/, ''), items: [] });
    else ingredients.at(-1).items.push(line);
  }
  const steps = data.steps.split('\n').map(line => line.trim()).filter(Boolean).map(line => {
    const divider = line.indexOf('|');
    const title = divider < 0 ? '' : line.slice(0, divider).trim();
    const text = divider < 0 ? line : line.slice(divider + 1).trim();
    const previous = base?.steps?.find(step => step.title === title && step.text === text);
    return { title, text, cue: previous?.cue, minutes: previous?.minutes };
  });
  return readRecipe({ ...data, ingredients, steps }, base);
}

async function keepAwake() {
  if (!cooking || wakeLock || document.hidden) return;
  try {
    const lock = await navigator.wakeLock?.request('screen');
    if (!lock) return;
    if (!cooking || wakeLock) await lock.release();
    else {
      wakeLock = lock;
      lock.addEventListener('release', () => { if (wakeLock === lock) wakeLock = undefined; });
    }
  } catch {
    // The device can deny the optional screen wake lock.
  }
}

function cookDialog() {
  const steps = currentRecipe.steps;
  const step = steps[stepIndex];
  showDialog(`<p class="eyebrow">Step ${stepIndex + 1} of ${steps.length}</p>
    <h2 id="dialog-title">${escape(step.title)}</h2>
    <p class="cook-step">${escape(step.text)}</p>
    ${step.cue ? `<p class="cue">${escape(step.cue)}</p>` : ''}
    ${step.minutes ? `<div class="form-actions"><button class="button button-outline" data-action="timer" data-minutes="${step.minutes}">Start ${step.minutes}-min timer</button></div>` : ''}
    <div class="form-actions" id="timer-row" ${timerEnd ? '' : 'hidden'}><output id="timer-readout" role="timer"></output>
      <button class="text-button" data-action="stop-timer">Clear timer</button></div>
    <div class="cook-nav">
      <button class="button button-outline" data-action="previous" ${stepIndex === 0 ? 'disabled' : ''}>← Back</button>
      <button class="button" data-action="next">${stepIndex === steps.length - 1 ? 'Finish' : 'Next step →'}</button>
    </div>`);
  updateTimer();
}

function updateTimer() {
  const row = document.querySelector('#timer-row');
  if (row) row.hidden = !timerEnd;
  if (!timerEnd) return;
  const seconds = Math.max(0, Math.ceil((timerEnd - Date.now()) / 1000));
  const readout = document.querySelector('#timer-readout');
  if (readout) readout.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  if (!seconds) {
    timerEnd = 0;
    if (row) readout.textContent = 'Time is up';
    notify('Cooking timer finished.');
  }
}
setInterval(updateTimer, 500);

document.addEventListener('click', async event => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const { action, target, minutes } = button.dataset;
  switch (action) {
    case 'add': addDialog(); break;
    case 'close': dialog.close(); break;
    case 'import': importDialog(target); break;
    case 'format': formatDialog(); break;
    case 'request-illustration': illustrationDialog(currentRecipe); break;
    case 'share-illustration': {
      const request = document.querySelector('#illustration-request');
      try {
        await navigator.share({ title: 'Table Book cover request', text: request.value });
      } catch (error) {
        if (error.name !== 'AbortError') notify('Sharing is unavailable. Use Copy request instead.');
      }
      break;
    }
    case 'edit': editDialog(currentRecipe); break;
    case 'manual': editDialog(); break;
    case 'confirm-import': {
      const currentImport = pendingImport;
      if (!currentImport) break;
      const errorBox = document.querySelector('#import-error');
      button.disabled = true;
      errorBox.textContent = '';
      try {
        const recipe = await addCoverPhoto(currentImport.recipe, document.querySelector('#import-photo')?.files?.[0]);
        if (dialog.open && currentImport === pendingImport && button.isConnected) {
          openRecipe(recipe, currentImport.replaceId);
        }
      } catch (error) {
        errorBox.textContent = error.message;
      } finally {
        button.disabled = false;
      }
      break;
    }
    case 'jump': {
      const section = document.getElementById(target);
      section?.focus({ preventScroll: true });
      section?.scrollIntoView({ block: 'start' });
      break;
    }
    case 'filter':
      filter = button.dataset.filter;
      document.querySelectorAll('.pill').forEach(pill => pill.setAttribute('aria-pressed', pill === button));
      renderCollection();
      break;
    case 'copy': {
      const request = document.getElementById(target || 'format-request');
      try {
        await navigator.clipboard.writeText(request.value);
        button.textContent = 'Copied ✓';
      } catch {
        request.focus();
        request.select();
        button.textContent = 'Text selected. Copy it now.';
      }
      break;
    }
    case 'reset':
      delete checked[currentRecipe.id];
      save();
      app.querySelectorAll('[data-ingredient]').forEach(input => { input.checked = false; });
      notify('Checklist cleared.');
      break;
    case 'cook':
      cooking = true;
      stepIndex = 0;
      cookDialog();
      keepAwake();
      break;
    case 'previous': stepIndex -= 1; cookDialog(); break;
    case 'next':
      if (stepIndex === currentRecipe.steps.length - 1) {
        dialog.close();
        notify('Recipe complete.');
      } else {
        stepIndex += 1;
        cookDialog();
      }
      break;
    case 'timer':
      if (timerEnd) notify('Clear the current timer before starting another.');
      else {
        timerEnd = Date.now() + Number(minutes) * 60000;
        updateTimer();
      }
      break;
    case 'stop-timer': timerEnd = 0; updateTimer(); break;
    case 'install':
      if (installPrompt) {
        await installPrompt.prompt();
        installPrompt = undefined;
      } else {
        showDialog(`<h2 id="dialog-title">Add to home screen</h2>
          ${location.protocol === 'file:' ? '<p>Open the hosted HTTPS version on your phone to install Tablebook.</p>' : ''}
          <p>On iPhone, open Tablebook in Safari. Tap Share, choose Add to Home Screen, turn on Open as Web App if shown, then tap Add.</p>
          <p style="margin-top:.75rem">On Android, open Tablebook in Chrome and choose Install and create shortcut or Add to Home screen from the menu.</p>`);
      }
      break;
  }
});

document.addEventListener('submit', async event => {
  const form = event.target;
  if (!['link-form', 'edit-form', 'import-form'].includes(form.id)) return;
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  try {
    if (form.id === 'link-form') {
      await submitLink(form, data, event.submitter?.value === 'save');
    } else {
      const base = recipes.find(recipe => recipe.id === form.dataset.target);
      const submit = event.submitter;
      if (submit) submit.disabled = true;
      const recipe = form.id === 'edit-form'
        ? await addCoverPhoto(manualRecipe(data, base), data.photo)
        : readRecipe(JSON.parse(data.recipe.trim().replace(/^\x60{3}(?:json)?\s*/i, '').replace(/\s*\x60{3}$/, '')), base);
      if (dialog.open && form.isConnected) openRecipe(recipe, base?.id);
    }
  } catch (error) {
    form.querySelector('.form-error').textContent = error instanceof SyntaxError
      ? 'That text could not be read. Paste the complete JSON recipe from ChatGPT.'
      : error.message;
  } finally {
    if (event.submitter) event.submitter.disabled = false;
  }
});

app.addEventListener('input', event => {
  if (event.target.id !== 'search') return;
  query = event.target.value;
  renderCollection();
});

app.addEventListener('change', event => {
  const key = event.target.dataset.ingredient;
  if (!key || !currentRecipe) return;
  const list = new Set(checked[currentRecipe.id] || []);
  if (event.target.checked) list.add(key);
  else list.delete(key);
  checked[currentRecipe.id] = Array.from(list);
  if (!save()) notify('Checklist saved for this session only.');
});

dialog.addEventListener('close', () => {
  pendingImport = undefined;
  cooking = false;
  wakeLock?.release().catch(() => {});
});
document.addEventListener('visibilitychange', keepAwake);
document.addEventListener('visibilitychange', refreshPublishedCovers);
document.addEventListener('error', event => {
  const image = event.target;
  if (image instanceof HTMLImageElement && image.dataset.coverFallback &&
      image.getAttribute('src') !== image.dataset.coverFallback) {
    image.src = image.dataset.coverFallback;
    image.alt = image.dataset.coverFallbackAlt;
  }
}, true);
window.addEventListener('hashchange', () => {
  if (dialog.open) dialog.close();
  renderRoute();
  window.scrollTo(0, 0);
});
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installPrompt = event;
});
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
renderRoute();
refreshPublishedCovers();

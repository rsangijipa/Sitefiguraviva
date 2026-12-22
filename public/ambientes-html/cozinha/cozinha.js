const recipes = {
  sopa: [
    { action: 'cut', button: 'Cortar cenoura', instruction: 'Corte a cenoura sobre a tábua.', camera: 'counter' },
    { action: 'stir', button: 'Mexer a sopa', instruction: 'Mexa a panela para misturar os ingredientes.', camera: 'stove' },
    { action: 'serve', button: 'Servir a sopa', instruction: 'O preparo terminou. Sirva a sopa.', camera: 'stove' },
  ],
  salada: [
    { action: 'cut', button: 'Cortar cenoura', instruction: 'Corte a cenoura em rodelas para a salada.', camera: 'counter' },
    { action: 'bowl', button: 'Juntar tomates e ervas', instruction: 'Junte os tomates e as ervas na tigela.', camera: 'bowls' },
    { action: 'serve', button: 'Servir a salada', instruction: 'Observe as cores dos ingredientes e sirva a salada.', camera: 'bowls' },
  ],
};

const id = name => document.getElementById(name);
const canvas = id('webgl-canvas');
const recipe = id('recipe');
const progress = id('progress');
const instruction = id('instruction');
const recipeAction = id('recipe-action');
const recipeSteps = id('recipe-steps');
const cameras = [...document.querySelectorAll('[data-camera]')];
const notes = id('cook-notes');
const noteStatus = id('note-status');
const notesKey = 'cozinha_descobertas_notes';
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const compact = matchMedia('(pointer: coarse), (max-width: 680px)').matches;

let step = 0;
let scene;
let graphicsUnavailable = false;
let options = {
  quality: compact ? 'leve' : 'equilibrado',
  effectsEnabled: !reducedMotion.matches && !compact,
  flameEnabled: !reducedMotion.matches,
  ambientMotion: !reducedMotion.matches,
};

function showRecipe() {
  const steps = recipes[recipe.value];
  const current = steps[step];
  progress.textContent = current ? `Etapa ${step + 1} de ${steps.length}` : 'Receita concluída';
  instruction.textContent = current?.instruction ?? 'Pronto! Você pode refazer a receita ou escolher outra.';
  recipeAction.textContent = current?.button ?? 'Preparar novamente';
  recipeSteps.replaceChildren(...steps.map((item, index) => {
    const row = document.createElement('li');
    row.textContent = item.button;
    if (index === step) row.setAttribute('aria-current', 'step');
    if (index < step) {
      row.dataset.complete = '';
      row.textContent += ' · concluída';
    }
    return row;
  }));
}

function setCamera(key, immediate = false) {
  scene?.setCameraPreset(key, immediate);
  for (const button of cameras) button.setAttribute('aria-pressed', String(button.dataset.camera === key));
}

function resetRecipe() {
  step = 0;
  scene?.reset();
  setCamera('counter');
  showRecipe();
}

function advance(action, fromScene = false) {
  const current = recipes[recipe.value][step];
  if (!current) return;
  if (current.action !== action) {
    if (fromScene) instruction.textContent = `Primeiro, siga esta etapa. ${current.instruction}`;
    return;
  }
  setCamera(current.camera);
  scene?.playAction(action);
  step += 1;
  showRecipe();
}

function applyOptions() {
  id('quality').value = options.quality;
  id('effects').checked = options.effectsEnabled;
  id('flame').checked = options.flameEnabled;
  id('motion').checked = options.ambientMotion;
  scene?.setOptions(options);
}

function useIllustratedMode() {
  graphicsUnavailable = true;
  scene = undefined;
  canvas.hidden = true;
  id('cameras').hidden = true;
  id('sound').hidden = true;
  id('settings-open').hidden = true;
  if (id('settings').open) id('settings').close();
  id('scene-status').textContent = 'Modo ilustrado. Use os botões para seguir a receita.';
  id('scene-status').hidden = false;
}

if (window.parent !== window) id('btn-launcher').hidden = true;
for (const button of cameras) button.addEventListener('click', () => setCamera(button.dataset.camera));
recipe.addEventListener('change', resetRecipe);
recipeAction.addEventListener('click', () => {
  const current = recipes[recipe.value][step];
  if (current) advance(current.action);
  else resetRecipe();
});
id('notes-open').addEventListener('click', () => id('notes').showModal());
id('settings-open').addEventListener('click', () => id('settings').showModal());
id('reset-recipe').addEventListener('click', resetRecipe);
id('save-note').addEventListener('click', () => {
  try {
    const value = notes.value.trim();
    if (value) localStorage.setItem(notesKey, value);
    else localStorage.removeItem(notesKey);
    noteStatus.textContent = value ? 'Reflexão salva neste navegador.' : 'Reflexão apagada.';
  } catch {
    noteStatus.textContent = 'Este navegador não permitiu salvar a reflexão.';
  }
});
notes.addEventListener('input', () => { noteStatus.textContent = ''; });
try { notes.value = localStorage.getItem(notesKey) ?? ''; } catch { /* Storage may be disabled. */ }
id('sound').addEventListener('click', () => {
  if (scene) id('sound').setAttribute('aria-pressed', String(scene.toggleSound()));
});

id('quality').addEventListener('change', event => {
  options.quality = event.currentTarget.value;
  applyOptions();
});
for (const [control, key] of [['effects', 'effectsEnabled'], ['flame', 'flameEnabled'], ['motion', 'ambientMotion']]) {
  id(control).addEventListener('change', event => {
    options[key] = event.currentTarget.checked;
    applyOptions();
  });
}
reducedMotion.addEventListener('change', event => {
  if (!event.matches) return;
  options = { ...options, effectsEnabled: false, flameEnabled: false, ambientMotion: false };
  applyOptions();
});

showRecipe();
recipe.disabled = recipeAction.disabled = id('notes-open').disabled = false;
applyOptions();
requestAnimationFrame(() => {
  void import('./cena.js').then(({ createKitchenScene }) => {
    scene = createKitchenScene(canvas, options, (action, name) => {
      if (action === 'spice') instruction.textContent = `${name}. ${recipes[recipe.value][step]?.instruction ?? 'Receita concluída.'}`;
      else advance(action, true);
    }, useIllustratedMode);
    if (graphicsUnavailable) return;
    canvas.hidden = false;
    id('cameras').hidden = false;
    id('sound').hidden = false;
    id('settings-open').hidden = false;
    scene.resize();
    setCamera(recipes[recipe.value][Math.max(0, step - 1)]?.camera ?? 'counter', true);
  }).catch(useIllustratedMode);
});

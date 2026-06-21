/**
 * CoC7 Skill Autoupdater
 *
 * Adds a button to the Call of Cthulhu 7th Edition character sheet header.
 * The button opens a dialog where you pick a skill (detected dynamically from
 * the actor, including homebrew/custom skills) and a number of attempts.
 *
 * Each attempt performs the system's development roll via `actor.developSkill`:
 *   - rolls 1D100; if the roll FAILS the skill check (total > skill value, or
 *     total >= 95), the skill increases by 1D10 (system handles this and posts
 *     a chat message per attempt).
 * Attempts run sequentially, so every attempt uses the value already increased
 * by the previous one.
 */

const MODULE_ID = 'coc7-skill-autoupdater';
const REQUIRED_SYSTEM = 'CoC7';

Hooks.once('init', () => {
  console.log(`${MODULE_ID} | Initialized`);
});

/** Add the header button to character sheets only, for owners only. */
Hooks.on('getActorSheetHeaderButtons', (sheet, buttons) => {
  if (game.system?.id !== REQUIRED_SYSTEM) return;

  const actor = sheet?.actor;
  if (!actor || actor.type !== 'character') return;
  if (!actor.isOwner) return;

  buttons.unshift({
    label: game.i18n.localize('CoC7SkillAutoupdater.ButtonLabel'),
    class: 'coc7-skill-autoupdater',
    icon: 'fas fa-dice-d10',
    onclick: () => openDialog(actor)
  });
});

/** Escape a string for safe insertion into HTML. */
function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[c]);
}

/** Dynamically collect the actor's skills (incl. homebrew), sorted by name. */
function getSkills(actor) {
  return actor.items
    .filter((i) => i.type === 'skill')
    .sort((a, b) => a.name.localeCompare(b.name, game.i18n.lang));
}

/** Best-effort numeric value of a skill. */
function skillValue(skill) {
  const v = Number(skill?.value);
  return Number.isFinite(v) && v >= 0 ? v : 0;
}

async function openDialog(actor) {
  const skills = getSkills(actor);
  if (!skills.length) {
    ui.notifications.warn(game.i18n.localize('CoC7SkillAutoupdater.NoSkills'));
    return;
  }

  const options = skills
    .map((s) => `<option value="${s.id}">${escapeHtml(s.name)} (${skillValue(s)}%)</option>`)
    .join('');

  const content = `
    <form class="coc7-skill-autoupdater-form">
      <div class="form-group">
        <label>${game.i18n.localize('CoC7SkillAutoupdater.SelectSkill')}</label>
        <select name="skillId">${options}</select>
      </div>
      <div class="form-group">
        <label>${game.i18n.localize('CoC7SkillAutoupdater.Attempts')}</label>
        <input type="number" name="attempts" value="1" min="1" step="1" />
      </div>
      <p class="notes">${game.i18n.localize('CoC7SkillAutoupdater.Hint')}</p>
    </form>`;

  new Dialog({
    title: game.i18n.localize('CoC7SkillAutoupdater.DialogTitle'),
    content,
    buttons: {
      run: {
        icon: '<i class="fas fa-dice-d10"></i>',
        label: game.i18n.localize('CoC7SkillAutoupdater.Run'),
        callback: (html) => runUpgrades(actor, html)
      },
      cancel: {
        icon: '<i class="fas fa-times"></i>',
        label: game.i18n.localize('CoC7SkillAutoupdater.Cancel')
      }
    },
    default: 'run'
  }).render(true);
}

async function runUpgrades(actor, html) {
  const root = html instanceof jQuery ? html[0] : html;
  const skillId = root.querySelector('[name="skillId"]')?.value;

  let attempts = parseInt(root.querySelector('[name="attempts"]')?.value, 10);
  if (!Number.isFinite(attempts) || attempts < 1) attempts = 1;

  let skill = actor.items.get(skillId);
  if (!skill) {
    ui.notifications.error(game.i18n.localize('CoC7SkillAutoupdater.SkillNotFound'));
    return;
  }

  const skillName = skill.name;
  const startValue = skillValue(skill);

  // Run the system's development roll sequentially. Each call re-reads the
  // (now derived/updated) skill value, so chained attempts compound correctly.
  for (let i = 0; i < attempts; i++) {
    if (typeof actor.developSkill !== 'function') {
      ui.notifications.error(game.i18n.localize('CoC7SkillAutoupdater.NoDevelopSkill'));
      return;
    }
    await actor.developSkill(skillId, false);
  }

  const endSkill = actor.items.get(skillId);
  const endValue = endSkill ? skillValue(endSkill) : startValue;
  const delta = endValue - startValue;

  const summary = game.i18n.format('CoC7SkillAutoupdater.Summary', {
    skill: escapeHtml(skillName),
    attempts,
    start: startValue,
    end: endValue,
    delta: delta >= 0 ? `+${delta}` : `${delta}`
  });

  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    flavor: game.i18n.localize('CoC7SkillAutoupdater.SummaryFlavor'),
    content: `<div class="coc7-skill-autoupdater-summary">${summary}</div>`
  });
}

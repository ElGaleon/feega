const PLAN = 'Plan first, in one short run: write five directions that differ in structure and idea, not in colour (what comes first, how the product is introduced, how much is said, what the eye does). Each fits the real content of this page and uses the components and tokens the project already has.';

const BUILD = 'Build one version per direction, in parallel when you can (feega_delegate, or your own background subagents), each with feega_variant_create then feega_variant_write. Name each version by its idea in two or three words. Write the files so the version shows as soon as its first draft works, then keep improving it.';

const LOOK = 'Every version looks at its own page before it is done: feega_look with the variant, at 1440 and at 390, the whole page in parts. Write its three worst faults, fix them, look again and check they are gone. Fix every collision, cut or overlap you see.';

const RULES = 'Rules for every version: no invented words (no copy, headings, claims, numbers, customers or logos the page does not already have); no decoration without a purpose; no button repeated; no coloured border on one side of a row, card or quote (selected is a fill or a full border) unless the site already does it.';

const TASTE = 'Read .feega/taste.md if it exists: lean towards what this person chose, stay away from what they left, and keep one of the five a surprise that breaks those habits.';

const COST = 'Each version costs about 2 dollars at list price. Say the estimate before you start, and make fewer if the person asks for fewer.';

const ANSWER = 'Answer in two lines with a link to each version on the canvas. Never paste screenshots into the chat.';

export const VERSIONS_INSTRUCTIONS = `When the person asks for versions, options or alternatives of a page or a section, in any chat: ${[COST, PLAN, BUILD, LOOK, RULES, TASTE, ANSWER].join(' ')}`;

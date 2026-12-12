import type { WhereField } from './editor-mode';

type Facts = Partial<Record<WhereField, string>>;

export const viewFacts = (() => {
  let facts = $state<Facts>({});

  return {
    get all() {
      return facts;
    },
    set(field: WhereField, value: string | null) {
      facts = value === null ? Object.fromEntries(Object.entries(facts).filter(([key]) => key !== field)) : { ...facts, [field]: value };
    }
  };
})();

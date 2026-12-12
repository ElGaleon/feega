import { ChatDetail, DETAIL_DEFAULT } from '../chat-detail';

export const chatDetail = $state<{ level: ChatDetail }>({ level: DETAIL_DEFAULT });

let save: (level: ChatDetail) => void = () => undefined;

export const saveDetailWith = (saver: (level: ChatDetail) => void) => (save = saver);

export function chooseDetail(level: ChatDetail) {
  chatDetail.level = level;
  save(level);
}

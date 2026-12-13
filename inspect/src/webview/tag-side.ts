export enum TagSide {
  Above = 'above',
  Below = 'below'
}

const TAG_HEIGHT_PX = 18;

export const tagSide = (boxTop: number): TagSide => (boxTop >= TAG_HEIGHT_PX ? TagSide.Above : TagSide.Below);

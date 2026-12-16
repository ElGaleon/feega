const GUEST_MENU = 'guest · not signed in';

export const accountMenuText = (email: string | null): string => email ?? GUEST_MENU;

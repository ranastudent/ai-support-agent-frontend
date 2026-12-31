export const LOOKS = {
  auto: 'Like the device of the visitor',
  light: 'Always light',
  dark: 'Always dark',
} as const;
export type Look = keyof typeof LOOKS;
export const isLook = (value: string): value is Look => value in LOOKS;

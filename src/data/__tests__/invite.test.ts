import { redirectSystemPath } from '@/app/+native-intent';

const open = (path: string) => redirectSystemPath({ path, initial: true });

it('opens an invite link on the join screen', () => {
  expect(open('tadabbar://?invite=PVMP2XC0')).toBe('/join?code=PVMP2XC0');
  expect(open('tadabbar://?invite=pvmp2xco')).toBe('/join?code=PVMP2XC0');
});

it('sends a broken invite to the join screen, which says so', () => {
  expect(open('tadabbar://?invite=abc')).toBe('/join?code=x');
});

it('leaves other links alone, and the first invite links', () => {
  for (const url of ['tadabbar://join?code=PVMP2XC0', 'tadabbar://', '/circles/1']) expect(open(url)).toBe(url);
});

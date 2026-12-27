import { gapName } from '../content/missing';
import type { Profile } from '../content/types';
import { fill } from './html';

const data = (profile: Profile, key: keyof Profile) => fill(profile[key], gapName(key));

export function renderCv(profile: Profile): string {
  return `<div class="cv">
  <h3 class="who">${data(profile, 'fullName')}</h3>
  <p>${data(profile, 'email')} · ${data(profile, 'place')}</p>
  <p>${data(profile, 'lookingFor')} · ${data(profile, 'graduation')} · ${data(profile, 'languages')}</p>
</div>`;
}

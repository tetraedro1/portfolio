export const KEYS = 4;

/** «next»: right, go on. «round»: that was the last one, the song has grown. */
export type Answer = 'next' | 'round' | 'wrong';

/** The song to repeat: one note longer in every round. */
export class Song {
  readonly notes: number[] = [];
  private position = 0;

  constructor(private readonly random: () => number = Math.random) {
    this.grow();
  }

  /** Rounds repeated without a mistake. */
  get rounds(): number {
    return this.notes.length - 1;
  }

  press(key: number): Answer {
    if (key !== this.notes[this.position]) return 'wrong';
    this.position++;
    if (this.position < this.notes.length) return 'next';
    this.position = 0;
    this.grow();
    return 'round';
  }

  private grow(): void {
    this.notes.push(Math.floor(this.random() * KEYS));
  }
}

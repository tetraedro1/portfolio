import { $ } from '../util/dom';
import { plural } from '../util/text';
import { type Answer, Song } from './song';
import type { Sound } from './sound';

const RECORD = 'pf.record';
const NOTES = [262, 330, 392, 523];

const wait = (milliseconds: number) => new Promise((done) => setTimeout(done, milliseconds));

/** Repeat the sequence. Every round is one step longer. */
export class Memory {
  /** The last key that was pressed: the pen draws it. */
  last: number | null = null;
  private song: Song | null = null;
  private listening = false;
  /** Grows with every song, so that an abandoned one stops playing. */
  private turn = 0;
  private readonly keys = [...$('keys').querySelectorAll('button')];

  constructor(
    private readonly sound: Sound,
    private readonly pressed: () => void,
    private readonly lost: () => void,
  ) {
    this.keys.forEach((key, k) => key.addEventListener('click', () => this.press(k)));
    $('song-start').addEventListener('click', () => {
      this.song = new Song();
      $('song-start').hidden = true;
      this.keys[0].focus();
      void this.play();
    });
  }

  stop(): void {
    this.turn++;
    this.song = null;
    this.listening = false;
    $('song-start').hidden = false;
    $('song-note').textContent = '';
  }

  private async play(): Promise<void> {
    const turn = ++this.turn;
    const { song } = this;
    if (!song) return;
    const round = `Ronda ${song.notes.length}.`;
    this.listening = false;
    $('song-note').textContent = `${round} Mira.`;
    await wait(650);
    for (const note of song.notes) {
      if (turn !== this.turn) return;
      await this.light(note, 380);
      await wait(140);
    }
    if (turn !== this.turn) return;
    this.listening = true;
    $('song-note').textContent = `${round} Te toca.`;
  }

  private press(key: number): void {
    this.last = key;
    this.pressed();
    void this.light(key, 220);
    if (!this.song || !this.listening) return;
    this.answer(this.song.press(key), this.song.rounds);
  }

  private answer(answer: Answer, rounds: number): void {
    if (answer === 'next') return;
    if (answer === 'round') {
      this.listening = false;
      const { turn } = this;
      void wait(500).then(() => {
        if (turn === this.turn) void this.play();
      });
      return;
    }
    const best = record(rounds);
    this.stop();
    this.lost();
    $('song-note').textContent =
      `Esa no era. Has aguantado ${plural(rounds, 'ronda', 'rondas')}. Tu récord: ${best}.`;
  }

  private async light(key: number, milliseconds: number): Promise<void> {
    this.keys[key].classList.add('on');
    this.sound.note(NOTES[key], milliseconds / 1000);
    await wait(milliseconds);
    this.keys[key].classList.remove('on');
  }
}

/** Saves the rounds if they are the most so far, and returns the most. */
function record(rounds: number): number {
  try {
    const best = Math.max(rounds, Number(localStorage.getItem(RECORD)) || 0);
    localStorage.setItem(RECORD, String(best));
    return best;
  } catch {
    // private windows may refuse storage
    return rounds;
  }
}

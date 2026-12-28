import type { Pen } from '../ink/pen';
import { $ } from '../util/dom';
import { clamp, mix } from '../util/math';
import { movement, SEEN } from './movement';

/** Milliseconds between looks at the camera. */
const EVERY = 34;

const EXCUSES: Record<string, string> = {
  NotAllowedError: 'No me has dado permiso para usar la cámara.',
  NotFoundError: 'No encuentro ninguna cámara.',
  NotReadableError: 'Otro programa está usando la cámara.',
};
const OTHERWISE = 'También funciona con el ratón o con el dedo.';

/** Waving at the camera pushes the ink. The picture never leaves this file. */
export class Hand {
  private stream: MediaStream | null = null;
  /** Grows every time it is switched on or off, so that late permissions are ignored. */
  private turn = 0;
  private readonly video = Object.assign(document.createElement('video'), {
    muted: true,
    playsInline: true,
  });
  private readonly small = Object.assign(document.createElement('canvas'), SEEN).getContext('2d', {
    willReadFrequently: true,
  })!;
  private readonly before = new Float32Array(SEEN.width * SEEN.height);
  private readonly at = { x: 0.5, y: 0.5 };

  constructor(private readonly pen: Pen) {
    $('camera').addEventListener('click', () => (this.stream ? this.stop() : void this.start()));
  }

  stop(): void {
    this.turn++;
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
    this.video.srcObject = null;
    $('camera').textContent = 'Encender la cámara';
    $('seen').hidden = true;
    $('hand-note').textContent = OTHERWISE;
  }

  private async start(): Promise<void> {
    const turn = ++this.turn;
    $('hand-note').textContent = 'Pidiendo permiso…';
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240, facingMode: 'user' },
      });
    } catch (error) {
      if (turn !== this.turn) return;
      const name = error instanceof Error ? error.name : '';
      $('hand-note').textContent = `${EXCUSES[name] ?? 'La cámara no responde.'} ${OTHERWISE}`;
      return;
    }
    // the visitor may have left while the browser was asking
    if (turn !== this.turn) return stream.getTracks().forEach((track) => track.stop());

    this.stream = stream;
    this.video.srcObject = stream;
    await this.video.play().catch(() => {});
    if (turn !== this.turn) return;
    $('camera').textContent = 'Apagar la cámara';
    $('seen').hidden = false;
    $('hand-note').textContent = this.pen.still
      ? 'Tienes las animaciones quitadas: la línea no se moverá.'
      : 'Agita la mano delante de la cámara.';
    this.watch(turn);
  }

  private watch(turn: number): void {
    if (turn !== this.turn) return;
    if (this.video.readyState > 1) this.look();
    setTimeout(() => this.watch(turn), EVERY);
  }

  private look(): void {
    const { width, height } = SEEN;
    // back to front, like a mirror
    this.small.setTransform(-1, 0, 0, 1, width, 0);
    this.small.drawImage(this.video, 0, 0, width, height);
    const frame = this.small.getImageData(0, 0, width, height);
    const moved = movement(frame.data, this.before);
    $<HTMLCanvasElement>('seen').getContext('2d')!.putImageData(frame, 0, 0);
    if (!moved || this.pen.still) return;
    this.at.x = mix(this.at.x, moved.x, 0.4);
    this.at.y = mix(this.at.y, moved.y, 0.4);
    const area = $('toy-art').getBoundingClientRect();
    // a little further than the hand, so the edges can be reached
    const reach = (value: number) => clamp((value - 0.5) * 1.5 + 0.5);
    this.pen.nudge(
      area.left + area.width * reach(this.at.x),
      area.top + area.height * reach(this.at.y),
      moved.amount * 9,
    );
  }
}

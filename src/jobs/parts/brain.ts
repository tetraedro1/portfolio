/** Every part is seen as a picture of 14 × 14 greys. */
export const PICTURE = 14;
export const INPUTS = PICTURE * PICTURE;
export const HIDDEN = 14;

export interface Opinion {
  good: number;
  bad: number;
  /** How strongly each hidden neuron reacted. Reused: copy it to keep it. */
  hidden: Float32Array;
}

/**
 * A neural network with one hidden layer, written by hand: 196 inputs, 14
 * neurons and two answers. Small enough to learn in seconds inside a web page.
 */
export class Brain {
  static readonly RATE = 0.02;

  readonly toHidden: Float32Array;
  readonly hiddenBias = new Float32Array(HIDDEN);
  /** First the 14 weights of «good», then the 14 of «bad». */
  readonly toOutput: Float32Array;
  readonly outputBias = new Float32Array(2);
  steps = 0;

  private readonly hidden = new Float32Array(HIDDEN);

  constructor(random: () => number = Math.random) {
    const around = (count: number, size: number) =>
      Float32Array.from({ length: count }, () => (random() * 2 - 1) * size);
    this.toHidden = around(INPUTS * HIDDEN, 0.12);
    this.toOutput = around(HIDDEN * 2, 0.5);
  }

  /** How many numbers it can change to learn. */
  get size(): number {
    return (
      this.toHidden.length + this.hiddenBias.length + this.toOutput.length + this.outputBias.length
    );
  }

  think(picture: Float32Array): Opinion {
    const { hidden, toHidden, toOutput } = this;
    for (let j = 0; j < HIDDEN; j++) {
      let sum = this.hiddenBias[j];
      for (let i = 0; i < INPUTS; i++) sum += toHidden[j * INPUTS + i] * picture[i];
      hidden[j] = Math.tanh(sum);
    }
    let good = this.outputBias[0];
    let bad = this.outputBias[1];
    for (let j = 0; j < HIDDEN; j++) {
      good += toOutput[j] * hidden[j];
      bad += toOutput[HIDDEN + j] * hidden[j];
    }
    // softmax: two scores become two probabilities
    const highest = Math.max(good, bad);
    const a = Math.exp(good - highest);
    const b = Math.exp(bad - highest);
    return { good: a / (a + b), bad: b / (a + b), hidden };
  }

  // #region learn
  /** One lesson: look at a picture, compare with the right answer, correct every weight. */
  learn(picture: Float32Array, label: 0 | 1): void {
    const { hidden, toHidden, toOutput } = this;
    const { good, bad } = this.think(picture);
    const goodError = good - (label === 0 ? 1 : 0);
    const badError = bad - (label === 1 ? 1 : 0);

    for (let j = 0; j < HIDDEN; j++) {
      // how much this neuron was to blame, before its own weights change
      const blame =
        (goodError * toOutput[j] + badError * toOutput[HIDDEN + j]) * (1 - hidden[j] ** 2);
      toOutput[j] -= Brain.RATE * goodError * hidden[j];
      toOutput[HIDDEN + j] -= Brain.RATE * badError * hidden[j];
      this.hiddenBias[j] -= Brain.RATE * blame;
      for (let i = 0; i < INPUTS; i++) toHidden[j * INPUTS + i] -= Brain.RATE * blame * picture[i];
    }
    this.outputBias[0] -= Brain.RATE * goodError;
    this.outputBias[1] -= Brain.RATE * badError;
    this.steps++;
  }
  // #endregion learn
}

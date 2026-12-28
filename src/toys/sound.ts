/** The noise of the pen on the paper and the notes of the memory game. Silent until asked. */
export class Sound {
  private context: AudioContext | null = null;
  private volume!: GainNode;
  private scratch!: GainNode;
  private filter!: BiquadFilterNode;
  private playing = false;

  get on(): boolean {
    return this.playing;
  }

  toggle(): boolean {
    this.context ??= this.wire();
    void this.context.resume();
    this.playing = !this.playing;
    this.volume.gain.setTargetAtTime(this.playing ? 1 : 0, this.context.currentTime, 0.1);
    return this.playing;
  }

  /** The faster the pen moves, the louder and sharper it sounds. */
  readonly write = (speed: number): void => {
    if (!this.context || !this.playing) return;
    const now = this.context.currentTime;
    this.scratch.gain.setTargetAtTime(speed * 0.09, now, 0.03);
    this.filter.frequency.setTargetAtTime(1700 + speed * 2200, now, 0.05);
  };

  note(frequency: number, seconds: number): void {
    if (!this.context || !this.playing) return;
    const now = this.context.currentTime;
    const tone = this.context.createOscillator();
    const envelope = this.context.createGain();
    tone.type = 'triangle';
    tone.frequency.value = frequency;
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.linearRampToValueAtTime(0.14, now + 0.006);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    tone.connect(envelope).connect(this.volume);
    tone.start(now);
    tone.stop(now + seconds + 0.02);
  }

  /** White noise through a filter: that is all a pen on paper is. */
  private wire(): AudioContext {
    const context = new AudioContext();
    const seconds = 2;
    const noise = context.createBuffer(1, context.sampleRate * seconds, context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const source = context.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    this.filter = new BiquadFilterNode(context, { type: 'bandpass', frequency: 2600, Q: 0.7 });
    this.scratch = new GainNode(context, { gain: 0 });
    this.volume = new GainNode(context, { gain: 0 });
    source.connect(this.filter).connect(this.scratch).connect(this.volume);
    this.volume.connect(context.destination);
    source.start();
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) void context.suspend();
      else if (this.playing) void context.resume();
    });
    return context;
  }
}

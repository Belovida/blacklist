const TRACKS = [
  { title: 'Me Robo El Show', file: 'music/me-robo-el-show.mp3' },
  { title: 'Sacúdete', file: 'music/sacudete.mp3' },
  { title: 'Sueños Perdidos', file: 'music/suenos-perdidos.mp3' },
  { title: 'Sola Solita', file: 'music/sola-solita.mp3' },
  { title: 'I Owe, So I Drive', file: 'music/i-owe-so-i-drive.mp3' },
  { title: 'Low', file: 'music/low.mp3' },
  { title: 'Storm Surge', file: 'music/storm-surge.mp3' },
  { title: 'Ghost in the Haze', file: 'music/ghost-in-the-haze.mp3' },
  { title: 'Leave a Legacy', file: 'music/leave-a-legacy.mp3' },
  { title: 'No, I’m Running', file: 'music/no-im-running.mp3' },
  { title: 'End of the Road', file: 'music/end-of-the-road.mp3' },
  { title: 'Drive Me Out of the Dark', file: 'music/drive-me-out-of-the-dark.mp3' },
  { title: 'Red Flag', file: 'music/red-flag.mp3' },
  { title: 'Hard Wired, Born Blind', file: 'music/hard-wired-born-blind.mp3' },
  { title: 'Rich', file: 'music/rich.mp3' },
  { title: 'City Life', file: 'music/city-life.mp3' },
  { title: 'Give It Up', file: 'music/give-it-up.mp3' },
  { title: 'Singularity', file: 'music/singularity.mp3' },
  { title: 'Tiny Spaceships', file: 'music/tiny-spaceships.mp3' },
  { title: 'Silent Grey', file: 'music/silent-grey.mp3' },
  { title: 'Disappointment Room', file: 'music/disappointment-room.mp3' },
  { title: 'That’s On You', file: 'music/thats-on-you.mp3' },
  { title: 'Made It Out Alive', file: 'music/made-it-out-alive.mp3' },
  { title: 'Extremely Bizarre Love Triangle', file: 'music/extremely-bizarre-love-triangle.mp3' },
];

// Second station: rock and metal takes on classical music (all CC BY, see CREDITS.md).
const CLASSIC = [
  { title: 'In the Hall of the Mountain King', file: 'music/mountain-king.mp3' },
  { title: 'Quasi una fantasia', file: 'music/quasi-una-fantasia.mp3' },
  { title: 'Night on Bald Mountain', file: 'music/night-on-bald-mountain.mp3' },
  { title: 'Toccata and Fugue in D Minor', file: 'music/toccata-and-fugue.mp3' },
];

// Third station: guitar rock with vocals (all CC BY from ccMixter, see CREDITS.md).
const ROCK = [
  { title: 'Come Home', file: 'music/come-home.mp3' },
  { title: 'Where You Are Now', file: 'music/where-you-are-now.mp3' },
  { title: 'Hard Wired, Born Blind', file: 'music/hard-wired-born-blind.mp3' },
  { title: 'Numbers', file: 'music/numbers.mp3' },
  { title: 'This Is the World We Wanted', file: 'music/world-we-wanted.mp3' },
  { title: 'City Life', file: 'music/city-life.mp3' },
  { title: 'Could Be', file: 'music/could-be.mp3' },
  { title: 'Singularity', file: 'music/singularity.mp3' },
  { title: "The Remixin' Blues", file: 'music/remixin-blues.mp3' },
];

// One station: every track (originals, hip-hop, rock, classical covers) shuffled together.
const ALL = [...new Map([...TRACKS, ...ROCK, ...CLASSIC].map((t) => [t.file, t])).values()];
export const STATIONS = [
  { id: 'nightshift', name: 'NIGHT SHIFT 106.3', tracks: ALL },
];
export const STATION_NAME = STATIONS[0].name;

export function createRadio(ac, out, onTrackChange, startStation = 0) {
  const gain = ac.createGain();
  gain.gain.value = 0.275;
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.ratio.value = 4;
  comp.attack.value = 0.005;
  comp.release.value = 0.2;
  gain.connect(comp);
  comp.connect(out);

  let recording;
  let station = startStation;
  let enabled = false;
  let current;
  const queues = STATIONS.map(() => []);
  function nextTrack() {
    const queue = queues[station];
    if (!queue.length) {
      queue.push(...STATIONS[station].tracks);
      for (let i = queue.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [queue[i], queue[j]] = [queue[j], queue[i]];
      }
    }
    if (queue.length > 1 && queue[0].file === current?.file) {
      const j = 1 + Math.floor(Math.random() * (queue.length - 1));
      [queue[0], queue[j]] = [queue[j], queue[0]];
    }
    current = queue.shift();
  }

  function loadTrack() {
    const { file } = current;
    recording.src = window.__ASSETS?.[file] || file;
  }

  function play() {
    recording.play().catch((error) => {
      if (error.name !== 'AbortError') console.warn('Radio playback failed:', error);
    });
  }

  return {
    get track() { return current?.title || ''; },
    get station() { return STATIONS[station].name; },
    setStation(i) {
      if (i === station) return;
      station = i;
      if (recording) { nextTrack(); loadTrack(); if (enabled) play(); }
    },
    setOn(on) {
      enabled = on;
      if (!enabled) {
        recording?.pause();
        return;
      }
      if (!recording) {
        recording = new Audio();
        ac.createMediaElementSource(recording).connect(gain);
        recording.addEventListener('ended', () => {
          if (!enabled) return;
          nextTrack();
          loadTrack();
          play();
          onTrackChange?.();
        });
        nextTrack();
        loadTrack();
      }
      if (recording.paused) play();
    },
  };
}

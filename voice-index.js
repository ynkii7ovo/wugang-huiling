const VOICES = {
  A1: {
    file: 'voice-a1.mp3',
    duration: 333.698,
    cues: {
      intro: 0.0,
      d0: 28.385,
      d1: 86.366,
      d2: 137.894,
      d3: 195.228,
      t0: 245.092,
      t1: 274.369,
      t2: 306.809
    }
  },
  A2: {
    file: 'voice-a2.mp3',
    duration: 293.357,
    cues: {
      intro: 0.0,
      d0: 26.09,
      d1: 78.361,
      d2: 118.593,
      d3: 161.237,
      t0: 206.504,
      t1: 235.563,
      t2: 264.991
    }
  },
  A3: {
    file: 'voice-a3.mp3',
    duration: 320.576,
    cues: {
      intro: 0.0,
      d0: 35.78,
      d1: 88.536,
      d2: 137.258,
      d3: 183.134,
      t0: 232.686,
      t1: 264.731,
      t2: 293.286
    }
  },
  A4: {
    file: 'voice-a4.mp3',
    duration: 299.588,
    cues: {
      intro: 0.0,
      d0: 26.066,
      d1: 73.468,
      d2: 123.973,
      d3: 167.509,
      t0: 214.338,
      t1: 243.381,
      t2: 270.438
    }
  },
  B1: {
    file: 'voice-b1.mp3',
    duration: 306.119,
    cues: {
      intro: 0.0,
      d0: 30.137,
      d1: 82.835,
      d2: 130.619,
      d3: 175.474,
      t0: 222.096,
      t1: 253.332,
      t2: 279.544
    }
  },
  B2: {
    file: 'voice-b2.mp3',
    duration: 304.479,
    cues: {
      intro: 0.0,
      d0: 32.983,
      d1: 80.608,
      d2: 123.475,
      d3: 170.333,
      t0: 217.266,
      t1: 244.579,
      t2: 273.452
    }
  },
  B3: {
    file: 'voice-b3.mp3',
    duration: 300.616,
    cues: {
      intro: 0.0,
      d0: 28.841,
      d1: 77.419,
      d2: 125.556,
      d3: 173.507,
      t0: 220.574,
      t1: 246.081,
      t2: 273.944
    }
  },
  B4: {
    file: 'voice-b4.mp3',
    duration: 302.857,
    cues: {
      intro: 0.0,
      d0: 33.423,
      d1: 82.552,
      d2: 130.293,
      d3: 170.798,
      t0: 221.829,
      t1: 251.917,
      t2: 278.4
    }
  },
  C1: {
    file: 'voice-c1.mp3',
    duration: 304.658,
    cues: {
      intro: 0.0,
      d0: 35.641,
      d1: 87.996,
      d2: 133.835,
      d3: 183.858,
      t0: 231.977,
      t1: 257.202,
      t2: 282.626
    }
  },
  C2: {
    file: 'voice-c2.mp3',
    duration: 301.416,
    cues: {
      intro: 0.0,
      d0: 31.508,
      d1: 82.979,
      d2: 129.804,
      d3: 178.158,
      t0: 222.749,
      t1: 249.296,
      t2: 279.365
    }
  },
  C3: {
    file: 'voice-c3.mp3',
    duration: 304.177,
    cues: {
      intro: 0.0,
      d0: 29.501,
      d1: 79.359,
      d2: 126.871,
      d3: 176.718,
      t0: 224.953,
      t1: 251.751,
      t2: 277.666
    }
  },
  C4: {
    file: 'voice-c4.mp3',
    duration: 295.181,
    cues: {
      intro: 0.0,
      d0: 30.385,
      d1: 82.419,
      d2: 129.466,
      d3: 173.908,
      t0: 219.791,
      t1: 245.096,
      t2: 268.109
    }
  },
  D1: {
    file: 'voice-d1.mp3',
    duration: 305.255,
    cues: {
      intro: 0.0,
      d0: 33.066,
      d1: 83.18,
      d2: 127.332,
      d3: 177.245,
      t0: 224.632,
      t1: 253.186,
      t2: 280.192
    }
  },
  D2: {
    file: 'voice-d2.mp3',
    duration: 319.066,
    cues: {
      intro: 0.0,
      d0: 31.843,
      d1: 88.8,
      d2: 139.628,
      d3: 190.984,
      t0: 239.944,
      t1: 266.854,
      t2: 297.058
    }
  },
  D3: {
    file: 'voice-d3.mp3',
    duration: 310.641,
    cues: {
      intro: 0.0,
      d0: 32.278,
      d1: 83.354,
      d2: 129.609,
      d3: 175.16,
      t0: 226.86,
      t1: 255.978,
      t2: 283.155
    }
  },
  D4: {
    file: 'voice-d4.mp3',
    duration: 313.31,
    cues: {
      intro: 0.0,
      d0: 31.925,
      d1: 81.205,
      d2: 129.968,
      d3: 176.452,
      t0: 226.941,
      t1: 257.595,
      t2: 285.22
    }
  },
  'A1-after': {
    file: 'after-a1.mp3',
    duration: 155.631,
    cues: { letter: 0.0, s0: 93.948, s1: 111.729, s2: 132.447 }
  },
  'A2-after': {
    file: 'after-a2.mp3',
    duration: 138.638,
    cues: { letter: 0.0, s0: 82.85, s1: 100.607, s2: 121.675 }
  },
  'A3-after': {
    file: 'after-a3.mp3',
    duration: 146.527,
    cues: { letter: 0.0, s0: 88.555, s1: 106.543, s2: 129.939 }
  },
  'A4-after': {
    file: 'after-a4.mp3',
    duration: 140.194,
    cues: { letter: 0.0, s0: 87.954, s1: 107.457, s2: 121.135 }
  },
  'B1-after': {
    file: 'after-b1.mp3',
    duration: 150.105,
    cues: { letter: 0.0, s0: 86.216, s1: 106.001, s2: 125.414 }
  },
  'B2-after': {
    file: 'after-b2.mp3',
    duration: 141.905,
    cues: { letter: 0.0, s0: 86.92, s1: 105.885, s2: 123.371 }
  },
  'B3-after': {
    file: 'after-b3.mp3',
    duration: 146.216,
    cues: { letter: 0.0, s0: 91.522, s1: 110.078, s2: 124.872 }
  },
  'B4-after': {
    file: 'after-b4.mp3',
    duration: 149.584,
    cues: { letter: 0.0, s0: 92.899, s1: 113.743, s2: 132.651 }
  },
  'C1-after': {
    file: 'after-c1.mp3',
    duration: 143.779,
    cues: { letter: 0.0, s0: 86.26, s1: 103.433, s2: 123.562 }
  },
  'C2-after': {
    file: 'after-c2.mp3',
    duration: 143.845,
    cues: { letter: 0.0, s0: 83.961, s1: 106.18, s2: 121.398 }
  },
  'C3-after': {
    file: 'after-c3.mp3',
    duration: 146.113,
    cues: { letter: 0.0, s0: 87.476, s1: 109.634, s2: 129.618 }
  },
  'C4-after': {
    file: 'after-c4.mp3',
    duration: 138.95,
    cues: { letter: 0.0, s0: 86.963, s1: 105.481, s2: 121.564 }
  },
  'D1-after': {
    file: 'after-d1.mp3',
    duration: 140.497,
    cues: { letter: 0.0, s0: 87.201, s1: 100.485, s2: 126.241 }
  },
  'D2-after': {
    file: 'after-d2.mp3',
    duration: 145.304,
    cues: { letter: 0.0, s0: 91.704, s1: 109.652, s2: 128.204 }
  },
  'D3-after': {
    file: 'after-d3.mp3',
    duration: 142.65,
    cues: { letter: 0.0, s0: 83.502, s1: 102.818, s2: 123.195 }
  },
  'D4-after': {
    file: 'after-d4.mp3',
    duration: 146.663,
    cues: { letter: 0.0, s0: 91.997, s1: 108.0, s2: 126.984 }
  },
  cross0: {
    file: 'cross-1.mp3',
    duration: 214.626,
    cues: { post: 0.0, reply: 23.242, a0: 45.831, a1: 97.097, a2: 145.489, registry: 188.988 }
  },
  cross1: {
    file: 'cross-2.mp3',
    duration: 215.487,
    cues: { post: 0.0, reply: 24.303, a0: 45.074, a1: 91.663, a2: 143.093, registry: 186.851 }
  },
  cross2: {
    file: 'cross-3.mp3',
    duration: 206.258,
    cues: { post: 0.0, reply: 25.694, a0: 49.726, a1: 91.138, a2: 135.798, registry: 178.133 }
  },
  cross3: {
    file: 'cross-4.mp3',
    duration: 203.461,
    cues: { post: 0.0, reply: 26.169, a0: 50.839, a1: 98.708, a2: 137.221, registry: 175.214 }
  }
};

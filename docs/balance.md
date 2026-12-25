# Balance simulation

Output of `LAB_PATIENCE=0 npm run sim -- 72`: a greedy bot taps for the first 30 seconds of each run, spends Ideas on Tricks then Learning Rate, builds a Rack whenever one costs under 5% of its Tokens, and trains a new model when Wisdom at least doubles after 5 minutes (until it buys Auto-Graduate). With `LAB_PATIENCE=0` it founds a Neolab as soon as it can (the default, 0.5, waits until that would add half its lifetime Inspiration). It starts the cheapest available research project whenever a slot is free. Once the Datacenter opens it overclocks whenever it can, buys the next hardware generation as soon as it can afford it, and spends spare Kilowatts on the Solar Garden and Prefab Racks. It studies one Domain at a time up to Mastery (Astronomy first). It does not attempt Breakthroughs. The bot plays around the clock, so real players will be slower.

Simulated 72 h. Train a New Model needs 1.0e+9 Tokens; Found a Neolab needs 1.0e+25 in one run.

First lab, run by run:

| Run | Run length (min) | Total time (min) | Peak Tokens | Wisdom gained | Wisdom in lab | Racks |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 13.3 | 13.3 | 1.0e+9 | 1 | 1 | 3 |
| 2 | 6.0 | 19.2 | 1.0e+9 | 1 | 2 | 3 |
| 3 | 6.7 | 25.9 | 8.0e+9 | 2 | 4 | 4 |
| 4 | 7.0 | 33.0 | 6.4e+10 | 4 | 8 | 5 |
| 5 | 7.7 | 40.7 | 5.2e+11 | 8 | 16 | 6 |
| 6 | 6.8 | 47.5 | 4.1e+12 | 16 | 32 | 7 |
| 7 | 5.0 | 52.5 | 1.1e+14 | 47 | 79 | 9 |
| 8 | 5.1 | 57.5 | 5.0e+14 | 79 | 158 | 9 |
| 9 | 5.0 | 62.5 | 6.9e+15 | 190 | 348 | 11 |
| 10 | 5.0 | 67.5 | 3.2e+17 | 686 | 1034 | 12 |
| 11 | 5.0 | 72.6 | 2.2e+19 | 2791 | 3825 | 14 |
| 12 | 5.0 | 77.6 | 1.1e+20 | 4734 | 8559 | 15 |
| 13 | 5.3 | 82.8 | 6.3e+20 | 8582 | 1.7e+4 | 16 |
| 14 | 5.2 | 88.0 | 5.0e+21 | 1.7e+4 | 3.4e+4 | 17 |
| 15 | 5.5 | 93.4 | 4.1e+22 | 3.4e+4 | 6.9e+4 | 18 |
| 16 | 5.8 | 99.2 | 3.3e+23 | 6.9e+4 | 1.4e+5 | 19 |
| 17 | 6.6 | 105.8 | 2.6e+24 | 1.4e+5 | 2.8e+5 | 20 |

Neolabs founded:

| Lab | Lab length (min) | Total time (min) | Models trained | Inspiration gained |
| --- | --- | --- | --- | --- |
| 1 | 112.9 | 112.9 | 17 | 13 |
| 2 | 58.9 | 171.8 | 11 | 22 |
| 3 | 72.7 | 244.5 | 26 | 36 |
| 4 | 17.6 | 262.1 | 29 | 54 |
| 5 | 8.7 | 270.7 | 30 | 68 |
| 6 | 6.2 | 276.9 | 31 | 87 |
| 7 | 6.6 | 283.5 | 34 | 114 |
| 8 | 6.7 | 290.2 | 35 | 134 |
| 9 | 7.1 | 297.3 | 37 | 160 |
| 10 | 7.2 | 304.5 | 39 | 184 |
| 11 | 13.0 | 317.4 | 43 | 223 |
| 12 | 14.9 | 332.4 | 44 | 251 |
| 13 | 13.4 | 345.8 | 44 | 283 |
| 14 | 11.0 | 356.7 | 44 | 319 |
| 15 | 16.5 | 373.2 | 47 | 359 |
| 16 | 21.7 | 395.0 | 51 | 398 |
| 17 | 33.9 | 428.9 | 50 | 434 |
| 18 | 71.5 | 500.4 | 60 | 527 |
| 19 | 79.3 | 579.7 | 56 | 589 |
| 20 | 92.7 | 672.4 | 60 | 635 |
| 21 | 80.1 | 752.4 | 64 | 692 |
| 22 | 91.6 | 844.0 | 59 | 742 |
| 23 | 104.2 | 948.2 | 59 | 792 |
| 24 | 138.6 | 1086.8 | 64 | 858 |
| 25 | 100.4 | 1187.3 | 63 | 915 |
| 26 | 87.4 | 1274.7 | 65 | 972 |
| 27 | 107.5 | 1382.2 | 71 | 1038 |
| 28 | 201.9 | 1584.0 | 74 | 1102 |
| 29 | 90.6 | 1674.7 | 70 | 1197 |
| 30 | 127.2 | 1801.8 | 66 | 1260 |
| 31 | 116.4 | 1918.2 | 67 | 1329 |
| 32 | 164.7 | 2082.9 | 69 | 1405 |
| 33 | 326.6 | 2409.5 | 73 | 1490 |
| 34 | 267.3 | 2676.8 | 79 | 1564 |
| 35 | 348.2 | 3025.0 | 76 | 1642 |
| 36 | 440.4 | 3465.4 | 76 | 1720 |
| 37 | 590.8 | 4056.2 | 84 | 1813 |
| 38 | 170.3 | 4226.5 | 73 | 1891 |

Research started:

| Project | Started at (h) | Takes (h) |
| --- | --- | --- |
| Lab Assistant | 3.2 | 0.5 |
| Longer Attention | 3.8 | 1 |
| Better Batteries | 3.8 | 2 |
| Wisdom Well | 4.8 | 3 |
| Overnight Curriculum | 5.8 | 4 |
| Idea Incubator | 7.8 | 6 |
| Daydream Engines | 9.8 | 8 |
| Trait Genetics | 13.9 | 12 |
| Permanent Tricks | 17.8 | 12 |
| Milestone Maestro | 25.9 | 16 |
| Night Owls | 29.9 | 24 |
| Self-Play | 42.0 | 24 |
| Inspired Founders | 53.9 | 24 |
| Teaching Assistants | 53.9 | 48 |
| Mixture of Experts | 66.3 | 48 |

Datacenter purchases:

| Purchase | At (h) |
| --- | --- |
| Valve Hall | 11.8 |
| GPU Barn | 27.1 |
| Prefab Racks 1 | 36.8 |
| Photonic Loom | 66.6 |

Domain levels at the end: astronomy 20, gardening 0, tinkering 0, storytelling 0, music 0, cooking 0.

Datacenter at the end: Solar Garden Lv 8, 86.3 kW banked, Prefab Lv 1.

Now in lab 39: 59 models, current run 1.1 min, earned 1.6e+116. Auto-graduations: 2075.

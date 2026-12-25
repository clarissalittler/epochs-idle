# Balance simulation

Output of `LAB_PATIENCE=0 npm run sim -- 72`: a greedy bot taps for the first 30 seconds of each run, spends Ideas on Tricks then Learning Rate, builds a Rack whenever one costs under 5% of its Tokens, and trains a new model when Wisdom at least doubles after 5 minutes (until it buys Auto-Graduate). With `LAB_PATIENCE=0` it founds a Neolab as soon as it can (the default, 0.5, waits until that would add half its lifetime Inspiration). It starts the cheapest available research project whenever a slot is free. Once the Datacenter opens it overclocks whenever it can, buys the next hardware generation as soon as it can afford it, and spends spare Kilowatts on the Solar Garden and Prefab Racks. The bot plays around the clock, so real players will be slower.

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
| 2 | 59.9 | 172.7 | 11 | 22 |
| 3 | 78.5 | 251.2 | 26 | 36 |
| 4 | 20.8 | 272.0 | 29 | 54 |
| 5 | 11.6 | 283.6 | 31 | 69 |
| 6 | 7.9 | 291.5 | 31 | 86 |
| 7 | 9.3 | 300.8 | 34 | 112 |
| 8 | 10.3 | 311.1 | 36 | 135 |
| 9 | 12.5 | 323.6 | 38 | 158 |
| 10 | 11.6 | 335.1 | 39 | 183 |
| 11 | 20.5 | 355.6 | 44 | 222 |
| 12 | 25.6 | 381.3 | 44 | 256 |
| 13 | 18.5 | 399.8 | 44 | 287 |
| 14 | 30.3 | 430.1 | 47 | 322 |
| 15 | 31.3 | 461.3 | 51 | 357 |
| 16 | 41.3 | 502.6 | 58 | 441 |
| 17 | 68.7 | 571.3 | 54 | 479 |
| 18 | 103.2 | 674.5 | 58 | 528 |
| 19 | 84.2 | 758.7 | 62 | 590 |
| 20 | 79.5 | 838.1 | 56 | 636 |
| 21 | 44.3 | 882.4 | 53 | 689 |
| 22 | 130.9 | 1013.4 | 59 | 744 |
| 23 | 108.2 | 1121.6 | 65 | 797 |
| 24 | 107.7 | 1229.3 | 66 | 852 |
| 25 | 160.2 | 1389.5 | 68 | 911 |
| 26 | 163.5 | 1553.0 | 72 | 970 |
| 27 | 117.7 | 1670.8 | 70 | 1038 |
| 28 | 121.8 | 1792.5 | 67 | 1100 |
| 29 | 151.8 | 1944.3 | 68 | 1187 |
| 30 | 232.6 | 2176.9 | 74 | 1261 |
| 31 | 259.7 | 2436.6 | 73 | 1329 |
| 32 | 231.4 | 2668.0 | 76 | 1402 |
| 33 | 317.1 | 2985.1 | 75 | 1482 |
| 34 | 375.0 | 3360.0 | 75 | 1560 |
| 35 | 466.4 | 3826.4 | 81 | 1646 |
| 36 | 311.1 | 4137.4 | 79 | 1721 |

Research started:

| Project | Started at (h) | Takes (h) |
| --- | --- | --- |
| Lab Assistant | 3.2 | 0.5 |
| Longer Attention | 3.7 | 1 |
| Better Batteries | 3.7 | 2 |
| Wisdom Well | 4.7 | 3 |
| Overnight Curriculum | 5.8 | 4 |
| Idea Incubator | 7.7 | 6 |
| Daydream Engines | 9.8 | 8 |
| Trait Genetics | 13.8 | 12 |
| Permanent Tricks | 17.8 | 12 |
| Milestone Maestro | 25.9 | 16 |
| Night Owls | 29.9 | 24 |
| Self-Play | 41.9 | 24 |
| Inspired Founders | 53.9 | 24 |
| Teaching Assistants | 53.9 | 48 |
| Mixture of Experts | 65.9 | 48 |

Datacenter purchases:

| Purchase | At (h) |
| --- | --- |
| Valve Hall | 11.8 |
| GPU Barn | 27.1 |
| Prefab Racks 1 | 36.8 |
| Photonic Loom | 66.6 |

Datacenter at the end: Solar Garden Lv 8, 86.5 kW banked, Prefab Lv 1.

Now in lab 37: 73 models, current run 7.1 min, earned 6.9e+123. Auto-graduations: 1980.

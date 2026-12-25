# Balance simulation

Output of `npm run sim -- 72`: a greedy bot taps for the first 30 seconds of each run, spends Ideas on Tricks then Learning Rate, builds a Rack whenever one costs under 5% of its Tokens, and trains a new model when Wisdom at least doubles after 5 minutes (until it buys Auto-Graduate). It founds a Neolab once that would add at least half its lifetime Inspiration (`LAB_PATIENCE=0` founds as soon as it can). It also starts the cheapest available research project whenever a slot is free. The bot plays around the clock, so real players will be slower.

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
| 6 | 9.5 | 293.1 | 33 | 97 |
| 7 | 15.9 | 309.0 | 39 | 146 |
| 8 | 50.8 | 359.8 | 46 | 219 |
| 9 | 75.7 | 435.5 | 53 | 328 |
| 10 | 265.5 | 701.0 | 64 | 492 |
| 11 | 338.3 | 1039.3 | 74 | 738 |
| 12 | 1023.2 | 2062.5 | 94 | 1107 |

Research started:

| Project | Started at (h) | Takes (h) |
| --- | --- | --- |
| Lab Assistant | 3.2 | 0.5 |
| Longer Attention | 3.7 | 1 |
| Wisdom Well | 3.7 | 3 |
| Overnight Curriculum | 4.7 | 4 |
| Idea Incubator | 6.8 | 6 |
| Daydream Engines | 8.8 | 8 |
| Trait Genetics | 12.8 | 12 |
| Permanent Tricks | 16.9 | 12 |
| Milestone Maestro | 25.5 | 16 |
| Night Owls | 28.9 | 24 |
| Self-Play | 41.8 | 24 |
| Inspired Founders | 53.5 | 24 |
| Teaching Assistants | 53.5 | 48 |
| Mixture of Experts | 66.8 | 48 |

Now in lab 13: 106 models, current run 136.2 min, earned 1.3e+120. Auto-graduations: 599.

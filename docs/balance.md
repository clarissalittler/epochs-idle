# Balance simulation

Output of `npm run sim -- 18`: a greedy bot taps for the first 30 seconds of each run, spends Ideas on Tricks then Learning Rate, builds a Rack whenever one costs under 5% of its Tokens, and trains a new model when Wisdom at least doubles after 5 minutes (until it buys Auto-Graduate). It founds a Neolab once that would add at least half its lifetime Inspiration (`LAB_PATIENCE=0` founds as soon as it can). Real players will be a bit slower.

Simulated 18 h. Train a New Model needs 1.0e+9 Tokens; Found a Neolab needs 1.0e+25 in one run.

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
| 3 | 77.9 | 250.7 | 26 | 36 |
| 4 | 21.0 | 271.6 | 29 | 54 |
| 5 | 12.4 | 284.0 | 31 | 70 |
| 6 | 9.8 | 293.8 | 34 | 98 |
| 7 | 16.1 | 309.9 | 40 | 147 |
| 8 | 48.5 | 358.4 | 46 | 220 |
| 9 | 98.0 | 456.4 | 57 | 330 |
| 10 | 361.2 | 817.6 | 66 | 495 |

Now in lab 11: 69 models, current run 13.5 min, earned 4.3e+76. Auto-graduations: 402.

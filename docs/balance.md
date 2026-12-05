# Balance simulation

Output of `npm run sim -- 18`: a greedy bot taps for the first 30 seconds of each run, spends Ideas on Tricks then Learning Rate, builds a Rack whenever one costs under 5% of its Tokens, and trains a new model when Wisdom at least doubles after 5 minutes (until it buys Auto-Graduate). It founds a Neolab once that would add at least half its lifetime Inspiration (`LAB_PATIENCE=0` founds as soon as it can). Real players will be a bit slower.

Simulated 18 h. Train a New Model needs 1.0e+9 Tokens; Found a Neolab needs 1.0e+25 in one run.

First lab, run by run:

| Run | Run length (min) | Total time (min) | Peak Tokens | Wisdom gained | Wisdom in lab | Racks |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 15.4 | 15.4 | 1.0e+9 | 1 | 1 | 3 |
| 2 | 9.0 | 24.4 | 1.0e+9 | 1 | 2 | 3 |
| 3 | 9.9 | 34.4 | 8.0e+9 | 2 | 4 | 4 |
| 4 | 11.0 | 45.3 | 6.4e+10 | 4 | 8 | 5 |
| 5 | 12.2 | 57.6 | 5.2e+11 | 8 | 16 | 6 |
| 6 | 11.6 | 69.2 | 4.1e+12 | 16 | 32 | 7 |
| 7 | 7.9 | 77.1 | 3.3e+13 | 32 | 64 | 8 |
| 8 | 8.3 | 85.4 | 2.6e+14 | 64 | 128 | 9 |
| 9 | 8.1 | 93.5 | 2.1e+15 | 128 | 256 | 10 |
| 10 | 7.5 | 101.0 | 1.7e+16 | 256 | 512 | 11 |
| 11 | 7.0 | 108.0 | 1.4e+17 | 513 | 1025 | 12 |
| 12 | 7.3 | 115.3 | 1.1e+18 | 1027 | 2052 | 13 |
| 13 | 7.9 | 123.2 | 8.6e+18 | 2052 | 4104 | 14 |
| 14 | 7.7 | 130.9 | 6.9e+19 | 4110 | 8214 | 15 |
| 15 | 8.7 | 139.5 | 5.6e+20 | 8238 | 1.6e+4 | 16 |
| 16 | 8.9 | 148.5 | 4.5e+21 | 1.6e+4 | 3.3e+4 | 17 |
| 17 | 10.2 | 158.7 | 3.6e+22 | 3.3e+4 | 6.6e+4 | 18 |
| 18 | 10.8 | 169.5 | 2.9e+23 | 6.6e+4 | 1.3e+5 | 19 |
| 19 | 10.6 | 180.1 | 2.3e+24 | 1.3e+5 | 2.6e+5 | 20 |

Neolabs founded:

| Lab | Lab length (min) | Total time (min) | Models trained | Inspiration gained |
| --- | --- | --- | --- | --- |
| 1 | 192.0 | 192.0 | 19 | 13 |
| 2 | 110.2 | 302.1 | 17 | 21 |
| 3 | 139.8 | 441.9 | 26 | 36 |
| 4 | 45.2 | 487.1 | 29 | 49 |
| 5 | 31.6 | 518.7 | 32 | 70 |
| 6 | 20.3 | 539.0 | 36 | 95 |
| 7 | 47.0 | 586.0 | 41 | 142 |
| 8 | 87.0 | 673.0 | 46 | 213 |
| 9 | 148.6 | 821.7 | 55 | 320 |

Now in lab 10: 63 models, current run 17.7 min, earned 8.1e+67. Auto-graduations: 331.

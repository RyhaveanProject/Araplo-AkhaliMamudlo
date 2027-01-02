# Car specs (agent 16)
Tags: S = sourced (URL), P = source covers a sibling variant, E = estimated / recalled, NO source found. Everything without a tag in the tables is E.
Original eight-car list was replaced by five on the user's request.

Sources
- [T1] https://evkx.net/models/tesla/model_s/model_s_85d/specifications/
- [T2] https://www.tesla.com/ownersmanual/2012_2020_models/en_jp/GUID-E414862C-CFA1-4A0B-9548-BE21C32CAA58.html
- [R1] https://www.ultimatespecs.com/de/car-specs/Land-Rover/111487/Land-Rover-Range-Rover-2018-50-V8-Supercharged.html
- [R2] https://www.auto-motor-und-sport.de/fahrbericht/range-rover-svautobiography-suv-test/technische-daten/ (L405, 550 PS)
- [V1] https://www.topgear.com/car-reviews/land-rover/range-rover-velar/30-p380-hse-4dr-auto/spec
- [V2] https://www.auto-motor-und-sport.de/fahrbericht/range-rover-velar-svautobiography-dynamic-edition-preis/technische-daten/ (Velar V8)
- [P1] https://attachments.priuschat.com/attachment-files/2018/03/141533_Brochure_Prius_-_2010_-_spec_page.pdf
- [P2] https://www.energy.gov/sites/prod/files/2014/02/f8/2010_prius_hevamerica.pdf (INL measurements)
- [L1] https://www.vazbook.ru/en/01/21011/main/tech/tehnicheskaya-harakteristika-avtomobiley

## tesla = Model S 85D (dual motor, 2014-2016, pre-facelift body)
| value | | tag |
|---|---|---|
| kerb 2184 kg; L/W/H 4979/1964/1445; wb 2960; track 1662/1700 | | S T1 |
| 311 kW, 660 Nm, 0-100 4.4 s, 250 km/h | T1 marks performance "unconfirmed" | S T1 |
| Cd .24, A 2.34; turning circle 11.3 m | T2 gives 12.3 m kerb to kerb for the 2012-2020 range; T1 used | S T1, conflict |
| 245/45 R19; 80.8 kWh usable | | S T1 |
| reduction 9.3:1 (small motors) | trims on T2 are later ones | P T2 |
| double wishbone front, multilink rear | | S T2 |
| wd .50, cgh .46, sRatio 14, curve above 9000 rpm, regen 60 kW, split .5, redline 18000, regenG .2, creep 450 Nm, rotor inertia .06 | | E |

## rrst = Range Rover L405 5.0 V8 Supercharged (2018 data, 525 PS)
| value | tag |
|---|---|
| 525 PS @6000, 625 Nm @2500; 2383 kg; 5000/1983/1836; wb 2922; track 1690/1683 | S R1 |
| 255/55 R20; turning circle 12.3 m; final 3.31; reverse 3.30; 0-100 5.4 s; 225 km/h | S R1 |
| forward ratios 4.71..0.67 | P R2 (4.70/3.13/2.10.., final 3.54 there) |
| Startech kit: its effect on mass, width, wheels and ride height is UNKNOWN; stock values used | - |
| Cd .35, A, wd .51, cgh .74, sRatio 17, split .5 | E |

## velar = Velar L560 P380 (3.0 V6 supercharged)
| value | tag |
|---|---|
| 380 PS @6500, 450 Nm; min kerb 1884 kg; L 4803, H 1665; wb 2874; 265/45 R21; 11.6 m; 250 km/h | S V1 |
| 0-100 5.3 s (V1 as 0-62 mph; may be the 0-60 figure) | S V1, doubtful |
| W 1930; track 1640/1657; 4.71/3.14/2.11/1.67/1.28/1/.84/.67, R 3.32; final 3.23 | P V2 (V8 model; P380 final may differ) |
| torque rpm band, Cd .32, A, wd .52, cgh .66, split .4, sRatio 16 | E |

## prius = XW30
| value | tag |
|---|---|
| 4460/1745/1480; wb 2700; track 1525/1520; 1380 kg; 195/65 R15; 10.4 m; Cd .25; clearance 140 mm | S P1 |
| engine 73 kW @5200, 142 Nm @4000; motor 60 kW/207 Nm; system 100 kW | S P1 |
| front share 59.6 % (.596); NiMH 201.6 V x 6.5 Ah = 1.3 kWh | S P2 |
| measured 60-0 mph 134.3 ft = 40.9 m -> 8.8 m/s2 -> 100-0 about 44 m; 0-60 mph 11.8 s; 107.8 mph within a mile | S P2 |
| 0-100 10.4 s, 180 km/h (manufacturer claim as recalled; P2 is slower), sRatio 14.6, A 2.2, cgh .54 | E |
NB torque is now the ENGINE curve; the old table held an inflated combined curve.

## vaz011 = VAZ-21011 1.3
| value | tag |
|---|---|
| 955 kg, axles 515/440 (.539); 63.7 hp net @5600; 9.4 kgf m (92 Nm) @3400 | S L1 |
| 3.75/2.30/1.49/1.0, R 3.87; final 4.1; steering box 16.4; 165/80 R13 (or 6.15-13) | S L1 |
| 0-100 18 s and 145 km/h with driver + 1; turning radius 5.6 m on outer front wheel track | S L1 |
| 80-0 in at most 43.2 m, fully laden (regulatory limit, not a capability) | S L1 |
| wishbones front, live rear axle on 4+1 rods, disc/drum, no ABS/TCS/ESP | S L1 |
| 4043/1611/1440, wb 2424, track 1349/1305, cgh .56 | E |
| CdA .96 m2 (Cd .54 x A 1.78) | E, back-solved from the sourced 47 kW and 145 km/h with 10 % driveline loss and Crr .012; not a measured drag value |
hp is 64 (net, GOST), not the 69 gross figure.

## Estimated by formula (all cars), m = kerb + 75 kg
- rW = .97 (rim/2 + width*aspect)
- k = (2 pi f)^2 * (corner mass - unsprung); c = 2 zeta sqrt(k * sprung corner)
- f front/rear Hz, zeta: tesla 1.25/1.38,.30/.32; rrst 1.08/1.20,.32/.34; velar 1.22/1.35,.30/.32; prius 1.25/1.40,.28/.30; vaz011 1.20/1.35,.24/.25
- yaw J = 1.02 m a b; pitch = .95 yaw; roll = .85 m (W^2+H^2)/12; A (where E) = .85 W H
- steer = atan(wb/(sqrt(Ro^2-wb^2)-trF/2)), Ro = turning circle/2 - tW/2 (VAZ: 5.6 directly)
- brake = 1.3 mu m g rW. mu, arb, arbR, unsprung masses, Iw, bb, shift, eff, converter values: engineering estimates
- braking 100-0 and lateral g targets in the bench: only the Prius braking value is measured, the rest are E
- diff pre/lock values, air:true on rrst and velar (air springs fitted or optional, per-car fit not checked): E

## Not usable / refused
auto-data.net, cars-data.com, wikiwand 403; zeperfs 429: not retried. Discarded as wrong generation: motor1 Range Rover (L322), Toyota UK 2024 PDF (2.0 Prius), ams SVR (Sport).
Lookups: about 49 (35 before the car list changed, 14 for the new cars).

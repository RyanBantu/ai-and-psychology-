# Model 2: What predicts men's derogation of women?

**Data:** Leigh, Shonagh (2024), "Same and Opposite Sex Harassment dataset", Mendeley Data, V1, doi:10.17632/vbx69szjng.1 (CC BY 4.0).
**Script:** `model2_derogation.py`. Full output is in `model2_output.txt`, the main figure is `model2_plot.png` and the assumption plots are `model2_residuals.png`.

## Sample and measures

- The data has 421 participants. Of these, 177 are men (`sex` = 1). No man had missing data, so all 177 are in the analysis. They are aged 18–30 (mean 23.4) and nearly all live in the UK.
- **Derogation (D):** how many of 4 verbal put-downs a man said he had directed at women. The 4 are calling them slut/loose, calling them gay/dyke, calling them prick/bitch, and spreading sexual rumours. The score is a **sum**, so it runs from 0 to 4. The column is `Derogation_oppositeSex_perp`.
- **Hostile sexism toward women (H):** the **mean** of 4 items, scored 1–6.
- **Sociosexuality (SOI):** the **mean** of the 9 SOI-R items, scored 1–9. Higher scores mean more openness to casual sex.
- There was no codebook in the dataset folder. Instead, the script rebuilds each scale from its items and checks it against the scale score already stored in the file. All three match exactly.

## Results

| | Mean | SD | r with D |
|---|---|---|---|
| Derogation (0–4) | 0.91 | 1.05 | – |
| Hostile sexism (1–6) | 2.50 | 1.22 | **.37** (p < .001) |
| Sociosexuality (1–9) | 4.45 | 1.60 | .13 (p = .09) |

**OLS model** (H and SOI mean-centred, HC3 robust SEs, R² = .15):

| Term | b | SE | p | Standardised β |
|---|---|---|---|---|
| Hostile sexism | **0.33** | 0.06 | < .001 | **.38** |
| Sociosexuality | 0.07 | 0.05 | .17 | .10 |
| H × SOI | −0.03 | 0.03 | .27 | −.06 |

**Partial derivatives:**

| | Estimate | 95% CI |
|---|---|---|
| dD/dH at low SOI (−1 SD) | 0.38 | 0.21 to 0.55 |
| dD/dH at average SOI | 0.33 | 0.21 to 0.45 |
| dD/dH at high SOI (+1 SD) | 0.27 | 0.13 to 0.41 |
| dD/dSOI at average H | 0.07 | −0.03 to 0.17 |

## What this means

- **Hostile sexism is the clear predictor.** A man who scores one point higher on hostile sexism reports about one-third more derogating behaviours toward women. A one-SD increase adds about 0.4 behaviours, a moderate effect (β = .38). Across the full range of hostile sexism, predicted derogation rises from about 0.4 to about 2 behaviours.
- **Sociosexuality adds little.** Its effect is small and positive but not statistically significant once hostile sexism is in the model.
- **There is no reliable interaction.** The hostile sexism slope is a bit flatter among men with high sociosexuality (0.27 vs 0.38), but this difference is not significant. The link between hostile sexism and derogation holds at every level of sociosexuality.
- The three predictors together explain about 15% of the variation in derogation. Most of the variation is due to other factors.

## Assumption checks and the logistic model

- D is a count. 46% of men scored 0 and the skew is 0.99, which meets the rule for "heavily skewed or mostly zeros". The residuals are non-normal (Shapiro-Wilk p < .001). The residual plot shows the striped pattern you get when the outcome only takes the values 0–4.
- Heteroscedasticity was not significant (Breusch-Pagan p = .15), and HC3 standard errors are used in any case. Multicollinearity is not a problem (all VIFs < 1.2), and no single case has a large influence on the fit (largest Cook's D = .09).
- To check the result, I also fit a **logistic model of any derogation (yes/no)**. 54% of men reported at least one behaviour. The results agree with the OLS model: hostile sexism is the only significant predictor. Each point of hostile sexism raises the odds of any derogation by 75% (OR = 1.75, 95% CI 1.31–2.35, p < .001), which is about 12.5 percentage points. Sociosexuality (OR = 1.17, p = .15) and the interaction (p = .71) are not significant. Every coefficient has the same sign in both models, so the main conclusion does not depend on the linear model.

## Limitations

- **Self-report.** Men may under-report behaviour they see as socially unacceptable, so derogation is probably underestimated. A man's answers on attitudes and on behaviour may also share a response style.
- **Cross-sectional, so not causal.** The data show that hostile sexism and derogation go together. They cannot show that one causes the other: derogating women could reinforce hostile attitudes, or a third factor could drive both.
- **UK sample.** The men are young (18–30) and almost all UK residents, so the results may not apply to other ages, countries or cultures.
- **Sample size.** With n = 177 men, the study can detect the hostile sexism effect but has little power to detect small effects. The null results for sociosexuality and for the interaction are therefore weak evidence, not evidence that these effects are absent.
- **Measurement.** Derogation is a count of 4 yes/no items, so it is coarse. The items do not record how often each behaviour happened.

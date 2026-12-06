# Model 2: what predicts men's derogation of women?

A regression analysis of whether **hostile sexism** and **sociosexuality** predict men's
self-reported verbal derogation of women, with a React website that presents the results
and lets visitors re-run the analysis in their browser.

**Author:** Ryan Bantu

**Data:** Leigh, Shonagh (2024). "Same and Opposite Sex Harassment dataset." Mendeley Data, V1.
doi: [10.17632/vbx69szjng.1](https://doi.org/10.17632/vbx69szjng.1). Licensed CC BY 4.0.

## Result in one line

Among 177 men, each point of hostile sexism (1–6 scale) goes with about 0.33 more
derogating behaviours (out of 4; β = .38, p < .001). Sociosexuality and the interaction
are not significant, and a logistic model of any derogation agrees.

## Contents

| Path | What it is |
|---|---|
| `model2_derogation.py` | Full analysis: scale scoring, OLS with HC3 SEs, partial derivatives, assumption checks, logistic model, plots |
| `model2_results.md` | Plain-English write-up and limitations |
| `model2_output.txt`, `model2_plot.png`, `model2_residuals.png` | Outputs of the script |
| `export_web_data.py` | Exports the data and chart numbers the website uses |
| `web/` | The React (Vite) website |
| `web/public/py/model2_derogation.py` | Browser version of the analysis, run by the site's terminal via Pyodide |

## Re-running the analysis

The original `.sav` file is not in this repo. Download it from the DOI link above, then:

```bash
python -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python model2_derogation.py "path/to/same and opposite sex harassment clean data.sav"
.venv/bin/python export_web_data.py "path/to/same and opposite sex harassment clean data.sav"
```

## The website

```bash
cd web && npm install && npm run dev
```

It deploys on Vercel as is: `vercel.json` builds the `web/` folder. The in-page terminal
loads Pyodide from the jsDelivr CDN and runs the real analysis in the visitor's browser.

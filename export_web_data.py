"""
Export the data and model results the website needs (web/public/data/).

  model2_data.csv   - item-level columns used by Model 2, all 421 participants
                      (for the in-browser Python terminal)
  model2_results.json - numbers behind the site's charts and tables

Run:  python export_web_data.py [path/to/data.sav]
"""
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import pyreadstat
import statsmodels.formula.api as smf
from scipy import stats

HERE = Path(__file__).resolve().parent
OUT = HERE / "web" / "public" / "data"
DATA = Path(sys.argv[1]) if len(sys.argv) > 1 else \
    Path.home() / "Downloads" / "Same and Opposite Sex Harassment dataset" / \
    "same and opposite sex harassment clean data.sav"

df, _ = pyreadstat.read_sav(str(DATA))
deg = [f"SHCI_eng_{i}_2" for i in (1, 2, 3, 6)]
hs = [f"hostileSexism_{i}" for i in (1, 2, 3, 4)]
soi = [f"sociosexuality{i}" for i in range(1, 10)]
OUT.mkdir(parents=True, exist_ok=True)
df[["sex"] + deg + hs + soi].to_csv(OUT / "model2_data.csv", index=False, float_format="%g")

men = df[df["sex"] == 1].copy()
men["D"] = men[deg].fillna(0).sum(axis=1)
men["H"] = men[hs].mean(axis=1)
men["SOI"] = men[soi].mean(axis=1)
men = men.dropna(subset=["D", "H", "SOI"])
Hm, Sm, Hs, Ss = men.H.mean(), men.SOI.mean(), men.H.std(), men.SOI.std()
men["Hc"], men["SOIc"] = men.H - Hm, men.SOI - Sm
ols = smf.ols("D ~ Hc + SOIc + Hc:SOIc", data=men).fit(cov_type="HC3")
z = men[["D", "H", "SOI"]].apply(lambda s: (s - s.mean()) / s.std())
olsz = smf.ols("D ~ H + SOI + H:SOI", data=z).fit(cov_type="HC3")
men["anyD"] = (men.D > 0).astype(int)
logit = smf.logit("anyD ~ Hc + SOIc + Hc:SOIc", data=men).fit(disp=0, cov_type="HC1")


def contrast(model, main, lvl):
    L = np.zeros(len(model.params))
    L[list(model.params.index).index(main)] = 1
    L[list(model.params.index).index("Hc:SOIc")] = lvl
    t = model.t_test(L)
    e = float(np.asarray(t.effect).ravel()[0])
    se = float(np.asarray(t.sd).ravel()[0])
    return {"est": e, "se": se, "p": float(np.asarray(t.pvalue).ravel()[0]),
            "lo": e - 1.96 * se, "hi": e + 1.96 * se}


grid = np.round(np.linspace(1, 6, 26), 2)
lines = {}
for key, lvl in [("low", -Ss), ("avg", 0.0), ("high", Ss)]:
    pr = ols.get_prediction(pd.DataFrame({"Hc": grid - Hm, "SOIc": lvl})).summary_frame()
    lines[key] = [{"h": float(h), "y": float(m), "lo": float(l), "hi": float(u)}
                  for h, m, l, u in zip(grid, pr["mean"], pr["mean_ci_lower"], pr["mean_ci_upper"])]


def r(a, b):
    rr, p = stats.pearsonr(men[a], men[b])
    return {"r": float(rr), "p": float(p)}


names = {"Intercept": "Intercept", "Hc": "Hostile sexism", "SOIc": "Sociosexuality",
         "Hc:SOIc": "H × SOI"}
out = {
    "n_total": int(len(df)), "n_men": int(len(men)), "n_women": int((df.sex == 2).sum()),
    "age_mean": float(men.age.mean()), "age_min": int(men.age.min()), "age_max": int(men.age.max()),
    "desc": {v: {"mean": float(men[v].mean()), "sd": float(men[v].std()),
                 "min": float(men[v].min()), "max": float(men[v].max()),
                 "skew": float(stats.skew(men[v]))} for v in ["D", "H", "SOI"]},
    "dist": [{"d": int(k), "n": int(v)} for k, v in men.D.value_counts().sort_index().items()],
    "corr": {"D_H": r("D", "H"), "D_SOI": r("D", "SOI"), "H_SOI": r("H", "SOI")},
    "ols": {"r2": float(ols.rsquared), "adj_r2": float(ols.rsquared_adj),
            "coefs": [{"term": names[k], "b": float(ols.params[k]), "se": float(ols.bse[k]),
                       "p": float(ols.pvalues[k]), "lo": float(ols.conf_int().loc[k, 0]),
                       "hi": float(ols.conf_int().loc[k, 1]),
                       "beta": float(olsz.params[k.replace("Hc", "H").replace("SOIc", "SOI")])}
                      for k in ols.params.index]},
    "slopes": [
        {"label": "Low SOI (−1 SD)", **contrast(ols, "Hc", -Ss)},
        {"label": "Average SOI", **contrast(ols, "Hc", 0.0)},
        {"label": "High SOI (+1 SD)", **contrast(ols, "Hc", Ss)},
    ],
    "dSOI": contrast(ols, "SOIc", 0.0),
    "lines": lines,
    "points": [{"h": float(h), "d": int(d)} for h, d in zip(men.H, men.D)],
    "logit": {"pct_any": float(men.anyD.mean()), "pseudo_r2": float(logit.prsquared),
              "coefs": [{"term": names[k], "or": float(np.exp(logit.params[k])),
                         "lo": float(np.exp(logit.conf_int().loc[k, 0])),
                         "hi": float(np.exp(logit.conf_int().loc[k, 1])),
                         "p": float(logit.pvalues[k])} for k in logit.params.index]},
    "diag": {"pct_zero": float((men.D == 0).mean()), "skew_D": float(stats.skew(men.D)),
             "shapiro_p": float(stats.shapiro(ols.resid).pvalue)},
}
(OUT / "model2_results.json").write_text(json.dumps(out, indent=1))
print("Wrote", OUT / "model2_data.csv", "and", OUT / "model2_results.json")

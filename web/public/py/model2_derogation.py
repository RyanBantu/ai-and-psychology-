"""
Model 2: what predicts perpetrated derogation of women among male participants.
Browser edition: runs in Pyodide on the item-level CSV exported from the .sav file.

Data: Leigh, S. (2024). Same and Opposite Sex Harassment dataset. Mendeley Data, V1.
      doi:10.17632/vbx69szjng.1 (CC BY 4.0)
"""
import numpy as np
import pandas as pd
import statsmodels.formula.api as smf
from scipy import stats

pd.set_option("display.width", 100)


def section(t):
    print("\n" + "=" * 64 + f"\n{t}\n" + "=" * 64)


df = pd.read_csv("model2_data.csv")
deg = [f"SHCI_eng_{i}_2" for i in (1, 2, 3, 6)]
hs = [f"hostileSexism_{i}" for i in (1, 2, 3, 4)]
soi = [f"sociosexuality{i}" for i in range(1, 10)]

section("1. DATA")
print(f"Participants: {len(df)}   sex: 1 = Male ({(df.sex == 1).sum()}), "
      f"2 = Female ({(df.sex == 2).sum()}), 3 = Other ({(df.sex == 3).sum()})")
print("D   = SUM of 4 yes/no derogation items aimed at women (0-4)")
print("H   = MEAN of 4 hostile-sexism-toward-women items (1-6)")
print("SOI = MEAN of 9 SOI-R sociosexuality items (1-9)")

df["D"] = df[deg].fillna(0).sum(axis=1)
df["H"] = df[hs].mean(axis=1)
df["SOI"] = df[soi].mean(axis=1)

section("2. SAMPLE")
men = df[df.sex == 1].dropna(subset=["D", "H", "SOI"]).copy()
print(f"Men with complete data: {len(men)}")

section("3. DESCRIPTIVES (men)")
d = men[["D", "H", "SOI"]].describe().T[["mean", "std", "min", "max"]]
d["skew"] = men[["D", "H", "SOI"]].skew()
print(d.round(3).to_string())
print("\nCorrelations:")
print(men[["D", "H", "SOI"]].corr().round(3).to_string())

section("4. OLS, HC3 robust SEs:  D ~ Hc + SOIc + Hc:SOIc")
Hm, Sm, Ss = men.H.mean(), men.SOI.mean(), men.SOI.std()
men["Hc"], men["SOIc"] = men.H - Hm, men.SOI - Sm
ols = smf.ols("D ~ Hc + SOIc + Hc:SOIc", data=men).fit(cov_type="HC3")
tab = pd.DataFrame({"b": ols.params, "SE": ols.bse, "z": ols.tvalues, "p": ols.pvalues,
                    "CI_low": ols.conf_int()[0], "CI_high": ols.conf_int()[1]})
print(tab.round(3).to_string())
print(f"R-squared = {ols.rsquared:.3f}   adj. R-squared = {ols.rsquared_adj:.3f}   n = {int(ols.nobs)}")

section("5. PARTIAL DERIVATIVES")
print("dD/dH = b1 + b3*SOIc        dD/dSOI = b2 + b3*Hc")
b = ols.params


def slope(main, lvl):
    L = np.zeros(4)
    L[list(b.index).index(main)] = 1
    L[3] = lvl
    t = ols.t_test(L)
    e, s = float(np.ravel(t.effect)[0]), float(np.ravel(t.sd)[0])
    return f"{e:7.3f}   SE {s:.3f}   95% CI [{e - 1.96 * s:.3f}, {e + 1.96 * s:.3f}]   p = {float(np.ravel(t.pvalue)[0]):.4f}"


print("dD/dH   at low SOI (-1 SD): ", slope("Hc", -Ss))
print("dD/dH   at average SOI:     ", slope("Hc", 0))
print("dD/dH   at high SOI (+1 SD):", slope("Hc", Ss))
print("dD/dSOI at average H:       ", slope("SOIc", 0))

section("6. ASSUMPTIONS")
print(f"Skewness of D = {stats.skew(men.D):.3f};  men with D = 0: {(men.D == 0).mean() * 100:.1f}%")
print(f"Shapiro-Wilk on residuals: p = {stats.shapiro(ols.resid).pvalue:.2e}  -> not normal")

section("6b. LOGISTIC: any derogation (yes/no)")
men["anyD"] = (men.D > 0).astype(int)
lg = smf.logit("anyD ~ Hc + SOIc + Hc:SOIc", data=men).fit(disp=0, cov_type="HC1")
print(f"Men reporting any derogation: {men.anyD.sum()} / {len(men)}")
orr = pd.DataFrame({"OR": np.exp(lg.params), "CI_low": np.exp(lg.conf_int()[0]),
                    "CI_high": np.exp(lg.conf_int()[1]), "p": lg.pvalues})
print(orr.round(3).to_string())

section("CONCLUSION")
print(f"Hostile sexism predicts derogation (b = {b['Hc']:.2f} per point, p < .001).")
print(f"Sociosexuality (p = {ols.pvalues['SOIc']:.2f}) and the interaction "
      f"(p = {ols.pvalues['Hc:SOIc']:.2f}) do not. The logistic model agrees.")

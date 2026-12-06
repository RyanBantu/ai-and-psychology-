"""
Model 2: what predicts perpetrated DEROGATION of women among MALE participants.

Data: Leigh, S. (2024). "Same and Opposite Sex Harassment dataset", Mendeley Data,
V1, doi:10.17632/vbx69szjng.1 (CC BY 4.0).

Model:  D = b0 + b1*H + b2*SOI + b3*(H*SOI)   (H and SOI mean-centred, OLS, HC3 SEs)

Variables (no codebook ships with the data; scoring was checked against the
pre-computed scale columns in the .sav file, which this script reproduces exactly):
  D   = Derogation_oppositeSex_perp: SUM of 4 yes/no items (SHCI_eng_{1,2,3,6}_2:
        called them slut/loose, gay/dyke, prick/bitch, spread sexual rumours),
        directed at the opposite sex. For men, the opposite sex = women. Range 0-4.
  H   = HostileSexism_ToWomen: MEAN of hostileSexism_1..4 (stored 1-6, labelled 0-5).
  SOI = Aggregate_Sociosexuality: MEAN of the 9 SOI-R items (1-9; item 6 is
        already reverse-keyed in the stored values).
  sex = 1 Male, 2 Female, 3 Other (biological sex).

Run:  python model2_derogation.py [path/to/data.sav]
Outputs (next to this script): model2_plot.png, model2_residuals.png,
model2_output.txt (full console output).
"""
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import pyreadstat
import statsmodels.api as sm
import statsmodels.formula.api as smf
from scipy import stats
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt

HERE = Path(__file__).resolve().parent
DEFAULT_DATA = Path.home() / "Downloads" / "Same and Opposite Sex Harassment dataset" / \
    "same and opposite sex harassment clean data.sav"
DATA = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_DATA

_log = []


def say(*args):
    text = " ".join(str(a) for a in args)
    print(text)
    _log.append(text)


def section(title):
    say("\n" + "=" * 72 + f"\n{title}\n" + "=" * 72)


pd.set_option("display.width", 140)
pd.set_option("display.max_columns", 20)

# ---------------------------------------------------------------- 1. load data
section("1. DATA")
if not DATA.exists():
    sys.exit(f"Data file not found: {DATA}")
df, meta = pyreadstat.read_sav(str(DATA))
say(f"File: {DATA.name}")
say(f"Rows (participants): {len(df)}   Columns: {df.shape[1]}")
say("\nAll columns (name | label):")
for c in df.columns:
    lab = (meta.column_names_to_labels.get(c) or "").replace("\n", " ")
    say(f"  {c} | {lab[:90]}")
say("\nSex coding:", meta.variable_value_labels["sex"])
say(df["sex"].map(meta.variable_value_labels["sex"]).value_counts(dropna=False).to_string())

# Rebuild the scales from items and check they match the stored scores
deg_items = [f"SHCI_eng_{i}_2" for i in (1, 2, 3, 6)]
hs_items = [f"hostileSexism_{i}" for i in (1, 2, 3, 4)]
soi_items = [f"sociosexuality{i}" for i in range(1, 10)]

df["D"] = df[deg_items].fillna(0).sum(axis=1)  # unticked checkbox = not done
df.loc[df[deg_items].isna().all(axis=1) & df["Derogation_oppositeSex_perp"].isna(), "D"] = np.nan
df["H"] = df[hs_items].mean(axis=1, skipna=False)
df["SOI"] = df[soi_items].mean(axis=1, skipna=False)

say("\nScale scoring (rebuilt from items vs stored column, max abs difference):")
for new, old, how in [("D", "Derogation_oppositeSex_perp", "SUM of 4 items"),
                      ("H", "HostileSexism_ToWomen", "MEAN of 4 items"),
                      ("SOI", "Aggregate_Sociosexuality", "MEAN of 9 items")]:
    diff = (df[new] - df[old]).abs().max()
    say(f"  {new:<4} = {how:<16} vs {old:<28} max diff = {diff:.3g}")

# ------------------------------------------------------- 2. men, complete cases
section("2. SAMPLE")
men = df[df["sex"] == 1].copy()
n_men = len(men)
men = men.dropna(subset=["D", "H", "SOI"])
say(f"Male participants: {n_men}; after dropping missing D/H/SOI: {len(men)} "
    f"({n_men - len(men)} dropped)")

# ---------------------------------------------------- 3. descriptives / corrs
section("3. DESCRIPTIVES (men)")
desc = men[["D", "H", "SOI"]].describe().T
desc["skew"] = men[["D", "H", "SOI"]].skew()
say(desc.round(3).to_string())
say("\nDistribution of D (number of derogation behaviours toward women):")
say(men["D"].value_counts().sort_index().to_string())

say("\nPearson correlations (p-values in brackets):")
cols = ["D", "H", "SOI"]
tab = pd.DataFrame(index=cols, columns=cols, dtype=object)
for a in cols:
    for b in cols:
        r, p = stats.pearsonr(men[a], men[b])
        tab.loc[a, b] = "1" if a == b else f"{r:.3f} [{p:.3f}]"
say(tab.to_string())
say("\nSpearman correlations (robust to D being a skewed count):")
say(men[cols].corr(method="spearman").round(3).to_string())

# -------------------------------------------------------------- 4. OLS model
section("4. OLS WITH HC3 ROBUST SEs:  D ~ Hc + SOIc + Hc:SOIc")
H_mean, SOI_mean = men["H"].mean(), men["SOI"].mean()
H_sd, SOI_sd = men["H"].std(), men["SOI"].std()
men["Hc"] = men["H"] - H_mean
men["SOIc"] = men["SOI"] - SOI_mean
ols = smf.ols("D ~ Hc + SOIc + Hc:SOIc", data=men).fit(cov_type="HC3")
say(ols.summary().as_text())
b = ols.params

# Standardised coefficients (D, H, SOI all z-scored) for effect size
z = men[["D", "H", "SOI"]].apply(lambda s: (s - s.mean()) / s.std())
ols_z = smf.ols("D ~ H + SOI + H:SOI", data=z).fit(cov_type="HC3")
say("\nStandardised coefficients (all variables z-scored, HC3):")
say(pd.DataFrame({"beta": ols_z.params, "p": ols_z.pvalues}).round(3).to_string())

# ------------------------------------------------------ 5. partial derivatives
section("5. PARTIAL DERIVATIVES (simple slopes)")
say("dD/dH   = b1 + b3*SOIc      dD/dSOI = b2 + b3*Hc")
say(f"(SOI mean = {SOI_mean:.3f}, SD = {SOI_sd:.3f};  H mean = {H_mean:.3f}, SD = {H_sd:.3f})")


def slope(coef_main, level):
    """Simple slope b_main + b3*level with HC3 SE via a linear contrast."""
    L = np.zeros(len(b))
    L[list(b.index).index(coef_main)] = 1
    L[list(b.index).index("Hc:SOIc")] = level
    t = ols.t_test(L)
    lo, hi = np.asarray(t.conf_int()).ravel()
    return float(np.asarray(t.effect).ravel()[0]), float(np.asarray(t.sd).ravel()[0]), \
        float(np.asarray(t.pvalue).ravel()[0]), lo, hi


rows = []
for name, lvl in [("dD/dH at low SOI (-1 SD)", -SOI_sd),
                  ("dD/dH at average SOI", 0.0),
                  ("dD/dH at high SOI (+1 SD)", SOI_sd)]:
    rows.append((name, *slope("Hc", lvl)))
rows.append(("dD/dSOI at average H", *slope("SOIc", 0.0)))
slopes = pd.DataFrame(rows, columns=["derivative", "estimate", "SE", "p", "CI_low", "CI_high"]) \
    .set_index("derivative")
say(slopes.round(3).to_string())

# -------------------------------------------------------- 6. assumption checks
section("6. ASSUMPTION CHECKS")
skew_D = stats.skew(men["D"])
pct_zero = (men["D"] == 0).mean() * 100
say(f"Skewness of D = {skew_D:.3f};  % of men with D = 0: {pct_zero:.1f}%")
resid, fitted = ols.resid, ols.fittedvalues
say(f"Residual skewness = {stats.skew(resid):.3f}, kurtosis (excess) = {stats.kurtosis(resid):.3f}")
sw = stats.shapiro(resid)
say(f"Shapiro-Wilk on residuals: W = {sw.statistic:.3f}, p = {sw.pvalue:.4f}")
bp = sm.stats.het_breuschpagan(resid, ols.model.exog)
say(f"Breusch-Pagan heteroscedasticity: LM = {bp[0]:.2f}, p = {bp[1]:.4f} "
    "(HC3 SEs are used regardless)")
vif_X = men[["Hc", "SOIc"]].assign(inter=men["Hc"] * men["SOIc"])
vif_X = sm.add_constant(vif_X)
from statsmodels.stats.outliers_influence import variance_inflation_factor, OLSInfluence
say("VIFs: " + ", ".join(f"{c}={variance_inflation_factor(vif_X.values, i):.2f}"
                         for i, c in enumerate(vif_X.columns) if c != "const"))
cooks = OLSInfluence(smf.ols("D ~ Hc + SOIc + Hc:SOIc", data=men).fit()).cooks_distance[0]
say(f"Max Cook's distance = {cooks.max():.3f} (cases > 4/n: {(cooks > 4 / len(men)).sum()})")

fig, axes = plt.subplots(1, 2, figsize=(10, 4))
rng = np.random.default_rng(1)
axes[0].scatter(fitted, resid + rng.uniform(-0.05, 0.05, len(resid)), s=12,
                color="#2a78d6", alpha=0.6)
axes[0].axhline(0, color="#888", lw=1)
axes[0].set(xlabel="Fitted D", ylabel="Residual (jittered)", title="Residuals vs fitted")
sm.qqplot(resid, line="s", ax=axes[1], markersize=3, color="#2a78d6")
axes[1].set_title("Normal Q-Q of residuals")
for ax in axes:
    ax.spines[["top", "right"]].set_visible(False)
fig.tight_layout()
fig.savefig(HERE / "model2_residuals.png", dpi=150)
plt.close(fig)
say("Saved residual plots -> model2_residuals.png")

heavy = abs(skew_D) > 1 or pct_zero > 40
say(f"\nD heavily skewed or mostly zeros? {'YES' if heavy else 'no'} "
    f"(rule: |skew| > 1 or > 40% zeros)")
logit = None
if heavy:
    section("6b. LOGISTIC MODEL: any derogation (D > 0) ~ Hc + SOIc + Hc:SOIc")
    men["anyD"] = (men["D"] > 0).astype(int)
    say(f"Men reporting any derogation: {men['anyD'].sum()} / {len(men)} "
        f"({men['anyD'].mean() * 100:.1f}%)")
    logit = smf.logit("anyD ~ Hc + SOIc + Hc:SOIc", data=men).fit(disp=0, cov_type="HC1")
    say(logit.summary().as_text())
    orr = pd.DataFrame({"OR": np.exp(logit.params),
                        "CI_low": np.exp(logit.conf_int()[0]),
                        "CI_high": np.exp(logit.conf_int()[1]),
                        "p": logit.pvalues})
    say("\nOdds ratios (per 1-point increase, other predictor at its mean):")
    say(orr.round(3).to_string())
    # Average marginal effects that account for the interaction term:
    #   dP/dH   = p(1-p) * (b_H   + b_HxS * SOIc), averaged over men
    #   dP/dSOI = p(1-p) * (b_SOI + b_HxS * Hc)
    # SEs by the delta method (numerical gradient, HC1 covariance).
    def ame(beta, var):
        xb = beta["Intercept"] + beta["Hc"] * men["Hc"] + beta["SOIc"] * men["SOIc"] \
            + beta["Hc:SOIc"] * men["Hc"] * men["SOIc"]
        p = 1 / (1 + np.exp(-xb))
        other = men["SOIc"] if var == "Hc" else men["Hc"]
        return float(np.mean(p * (1 - p) * (beta[var] + beta["Hc:SOIc"] * other)))

    say("\nAverage marginal effects (change in probability per 1 point, incl. interaction):")
    V = logit.cov_params()
    for var, lab in [("Hc", "Hostile sexism"), ("SOIc", "Sociosexuality")]:
        est = ame(logit.params, var)
        g = np.zeros(len(logit.params))
        for i, k in enumerate(logit.params.index):
            bp = logit.params.copy()
            bp[k] += 1e-6
            g[i] = (ame(bp, var) - est) / 1e-6
        se = float(np.sqrt(g @ V.values @ g))
        zv = est / se
        say(f"  {lab:<15} AME = {est:.3f}  SE = {se:.3f}  95% CI [{est - 1.96 * se:.3f}, "
            f"{est + 1.96 * se:.3f}]  p = {2 * stats.norm.sf(abs(zv)):.4f}")

    say("\nComparison of OLS (count 0-4) and logistic (any vs none):")
    comp = pd.DataFrame({
        "OLS_b": ols.params, "OLS_p": ols.pvalues,
        "Logit_logOR": logit.params, "Logit_p": logit.pvalues,
    }).round(3)
    comp["same_sign"] = np.sign(comp["OLS_b"]) == np.sign(comp["Logit_logOR"])
    say(comp.to_string())

    # Logit simple slopes of H at low/avg/high SOI (log-odds scale)
    say("\nLogit: slope of H (log-odds) at low/avg/high SOI:")
    lb = logit.params
    for name, lvl in [("low", -SOI_sd), ("avg", 0.0), ("high", SOI_sd)]:
        L = np.zeros(len(lb))
        L[list(lb.index).index("Hc")] = 1
        L[list(lb.index).index("Hc:SOIc")] = lvl
        t = logit.t_test(L)
        est = float(np.asarray(t.effect).ravel()[0])
        p = float(np.asarray(t.pvalue).ravel()[0])
        say(f"  {name:>4} SOI: log-odds slope = {est:.3f} (OR = {np.exp(est):.2f}), p = {p:.4f}")

# ------------------------------------------------------------------ 7. plot
section("7. PLOT")
h_grid = np.linspace(men["H"].min(), men["H"].max(), 100)
fig, ax = plt.subplots(figsize=(7, 4.6))
ax.scatter(men["H"] + rng.uniform(-0.04, 0.04, len(men)),
           men["D"] + rng.uniform(-0.08, 0.08, len(men)),
           s=10, color="#9a9a94", alpha=0.35, zorder=1, label="Observed (jittered)")
# Ordinal one-hue ramp: light -> dark = low -> high sociosexuality
styles = [("Low SOI (-1 SD)", -SOI_sd, "#6da7ec"),
          ("Average SOI", 0.0, "#2a78d6"),
          ("High SOI (+1 SD)", SOI_sd, "#104281")]
for label, lvl, col in styles:
    grid = pd.DataFrame({"Hc": h_grid - H_mean, "SOIc": lvl})
    pr = ols.get_prediction(grid).summary_frame(alpha=0.05)
    ax.fill_between(h_grid, pr["mean_ci_lower"], pr["mean_ci_upper"], color=col, alpha=0.12, lw=0)
    ax.plot(h_grid, pr["mean"], color=col, lw=2, label=label, zorder=3)
ax.set_xlabel("Hostile sexism toward women (item mean, 1-6)")
ax.set_ylabel("Predicted derogation of women (0-4)")
ax.set_title(f"Model 2: predicted derogation by hostile sexism, men (n = {len(men)})",
             fontsize=11, loc="left")
ax.set_ylim(-0.3, 4.3)
ax.set_xlim(h_grid[0] - 0.1, h_grid[-1] + 0.1)
ax.grid(axis="y", color="#e6e6e3", lw=0.8)
ax.spines[["top", "right"]].set_visible(False)
ax.legend(frameon=False, fontsize=8.5, loc="upper left")
ax.text(0, -0.17, "Lines: OLS predictions with 95% CI (HC3). SOI = sociosexuality.",
        transform=ax.transAxes, fontsize=8, color="#666")
fig.tight_layout()
fig.savefig(HERE / "model2_plot.png", dpi=150)
plt.close(fig)
say("Saved -> model2_plot.png")

(HERE / "model2_output.txt").write_text("\n".join(_log) + "\n")
print("\nFull output saved -> model2_output.txt")

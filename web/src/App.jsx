import { useEffect, useState } from 'react'
import { DistributionChart, ScatterChart, PredictionChart, ForestChart, SOI_COLORS } from './charts.jsx'
import Terminal from './Terminal.jsx'

const DOI = 'https://doi.org/10.17632/vbx69szjng.1'
const MENDELEY = 'https://data.mendeley.com/datasets/vbx69szjng/1'

const f2 = (v) => v.toFixed(2)
const f3 = (v) => v.toFixed(3)
const pval = (p) => (p < 0.001 ? '< .001' : p.toFixed(3).replace(/^0/, ''))
const r2 = (v) => v.toFixed(2).replace(/^0/, '')

function Table({ head, rows, hl = [] }) {
  return (
    <div className="table-wrap">
      <table>
        <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className={hl.includes(i) ? 'hl' : ''}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function App() {
  const [d, setD] = useState(null)
  const [err, setErr] = useState(null)

  useEffect(() => {
    fetch(import.meta.env.BASE_URL + 'data/model2_results.json')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
      .then(setD)
      .catch((e) => setErr(String(e)))
  }, [])

  if (err) return <div className="page"><div className="col" style={{ padding: '80px 0' }}>Could not load results ({err}).</div></div>
  if (!d) return <div className="page"><div className="col muted" style={{ padding: '80px 0' }}>Loading…</div></div>

  const c = Object.fromEntries(d.ols.coefs.map((x) => [x.term, x]))
  const lg = Object.fromEntries(d.logit.coefs.map((x) => [x.term, x]))
  const H = c['Hostile sexism'], S = c['Sociosexuality'], X = c['H × SOI']
  const lineLo = d.lines.avg[0].y, lineHi = d.lines.avg[d.lines.avg.length - 1].y

  return (
    <>
      <div className="topbar page">
        <div className="wide">
          <span className="brand">model2 / derogation</span>
          <nav>
            <a href="#data">Data</a>
            <a href="#model">Model</a>
            <a href="#results">Results</a>
            <a href="#conclusion">Conclusion</a>
            <a href="#run">Run it</a>
          </nav>
        </div>
      </div>

      <main className="page">
        <header className="hero col">
          <p className="kicker">Social psychology · Regression analysis</p>
          <h1>Hostile sexism, not sociosexuality, predicts men’s verbal derogation of women</h1>
          <p className="dek">
            Among {d.n_men} men, those who held more hostile attitudes toward women reported
            putting women down more often. Openness to casual sex added little, and it did not
            change that link.
          </p>
          <div className="byline">
            <span><strong>By</strong> Ryan Bantu</span>
            <span><strong>Data</strong> Leigh (2024), <a href={DOI}>Mendeley Data</a></span>
            <span><strong>Sample</strong> {d.n_men} men, aged {d.age_min}–{d.age_max}, UK</span>
            <span><strong>Method</strong> OLS with interaction, HC3 SEs</span>
          </div>
        </header>

        <div className="col">
          <div className="stats" role="list">
            <div className="stat" role="listitem"><div className="v">{d.n_men}</div><div className="l">men in the analysis</div></div>
            <div className="stat" role="listitem"><div className="v">+{f2(H.b)}</div><div className="l">put-downs per point of hostile sexism</div></div>
            <div className="stat" role="listitem"><div className="v">{f2(lg['Hostile sexism'].or)}×</div><div className="l">odds of any derogation per point</div></div>
            <div className="stat" role="listitem"><div className="v">{Math.round(d.ols.r2 * 100)}%</div><div className="l">of variation explained (R²)</div></div>
          </div>

          {/* ------------------------------------------------ DATA */}
          <section id="data">
            <h2><span className="num">01</span>The question and the data</h2>
            <p className="lead">
              Some men verbally put women down: calling them names, spreading sexual rumours about them.
              This analysis asks which attitudes go with doing that more often. It tests two candidates,
              and whether the second strengthens or weakens the first.
            </p>
            <p>
              The data are the <a href={MENDELEY}>Same and Opposite Sex Harassment dataset</a> (Leigh, 2024),
              published openly on Mendeley Data under a CC BY 4.0 licence. {d.n_total} adults completed an
              anonymous online survey; {d.n_men} were men, and all of them had complete data on the three
              measures below.
            </p>
            <div className="measures">
              <div className="measure">
                <div className="sym">D</div>
                <div>
                  <div className="name">Derogation of women: the outcome</div>
                  <div className="desc">
                    How many of four put-downs a man said he had aimed at women: calling them slut/loose,
                    calling them gay/dyke, calling them prick/bitch, and spreading sexual rumours.
                    Each is yes/no, so the score is a sum from 0 to 4.
                  </div>
                </div>
              </div>
              <div className="measure">
                <div className="sym">H</div>
                <div>
                  <div className="name">Hostile sexism toward women</div>
                  <div className="desc">Mean agreement with four statements, scored 1–6. Higher means more hostile.</div>
                </div>
              </div>
              <div className="measure">
                <div className="sym">SOI</div>
                <div>
                  <div className="name">Sociosexuality</div>
                  <div className="desc">
                    Mean of the nine-item Revised Sociosexual Orientation Inventory, scored 1–9.
                    Higher means more open to sex without commitment: past behaviour, attitudes and desire.
                  </div>
                </div>
              </div>
            </div>

            <div className="aside">
              <h3>What is hostile sexism?</h3>
              <p>
                It is openly resentful attitudes toward women, part of Glick and Fiske’s
                Ambivalent Sexism Inventory (1996). Its counterpart, <em>benevolent</em> sexism,
                sounds positive (women as pure and in need of protection) but is still sexist.
                Here it is measured by how much a man agrees that women:
              </p>
              <ol>
                <li>seek special favours under the guise of asking for equality</li>
                <li>read sexism into innocent remarks or acts</li>
                <li>try to gain power by getting control over men</li>
                <li>complain of discrimination when they lose to men in a fair competition</li>
              </ol>
              <p className="muted small">Items paraphrased. The men averaged {f2(d.desc.H.mean)} on the 1–6 scale (SD {f2(d.desc.H.sd)}).</p>
            </div>

            <h3>What the men reported</h3>
            <p>
              Derogation was common but mostly limited: {Math.round((1 - d.diag.pct_zero) * 100)}% of men reported
              at least one of the four behaviours, but only {d.dist.filter((x) => x.d >= 3).reduce((a, x) => a + x.n, 0)} reported
              three or more. Higher hostile sexism goes with more derogation (r = {r2(d.corr.D_H.r)}, p {pval(d.corr.D_H.p)}).
              Sociosexuality’s correlation is weaker (r = {r2(d.corr.D_SOI.r)}, p = {pval(d.corr.D_SOI.p)}).
            </p>
            <div className="two-up">
              <figure style={{ margin: '12px 0' }}>
                <div className="fig-card">
                  <p className="fig-title">How many put-downs each man reported</p>
                  <p className="fig-sub">Number of men, n = {d.n_men}</p>
                  <DistributionChart dist={d.dist} n={d.n_men} />
                </div>
              </figure>
              <figure style={{ margin: '12px 0' }}>
                <div className="fig-card">
                  <p className="fig-title">Hostile sexism and derogation</p>
                  <p className="fig-sub">One dot per man, jittered so overlapping dots show</p>
                  <ScatterChart points={d.points} />
                </div>
              </figure>
            </div>
            <Table
              head={['', 'Mean', 'SD', 'Min', 'Max', 'r with D']}
              rows={[
                ['Derogation (0–4)', f2(d.desc.D.mean), f2(d.desc.D.sd), d.desc.D.min, d.desc.D.max, '—'],
                ['Hostile sexism (1–6)', f2(d.desc.H.mean), f2(d.desc.H.sd), f2(d.desc.H.min), f2(d.desc.H.max), `${r2(d.corr.D_H.r)}`],
                ['Sociosexuality (1–9)', f2(d.desc.SOI.mean), f2(d.desc.SOI.sd), f2(d.desc.SOI.min), f2(d.desc.SOI.max), `${r2(d.corr.D_SOI.r)}`],
              ]}
            />
          </section>

          {/* ------------------------------------------------ MODEL */}
          <section id="model">
            <h2><span className="num">02</span>The model</h2>
            <p>
              Derogation is regressed on hostile sexism, sociosexuality and their product. The product
              term asks whether the effect of hostile sexism changes with sociosexuality.
            </p>
            <div className="equation">
              D = b<sub>0</sub> + b<sub>1</sub>·H + b<sub>2</sub>·SOI + b<sub>3</sub>·(H × SOI)
            </div>
            <p>
              Both predictors are mean-centred first, so b<sub>1</sub> is the effect of hostile sexism for a
              man of average sociosexuality, and b<sub>2</sub> the effect of sociosexuality at average hostile
              sexism. The model is fitted by ordinary least squares with HC3 heteroscedasticity-robust standard
              errors (Python, <code>statsmodels</code>). The effect of each predictor is its partial derivative:
            </p>
            <div className="equation">
              ∂D/∂H = b<sub>1</sub> + b<sub>3</sub>·SOI<span className="c">     ∂D/∂SOI = b<sub>2</sub> + b<sub>3</sub>·H</span>
            </div>
          </section>

          {/* ------------------------------------------------ RESULTS */}
          <section id="results">
            <h2><span className="num">03</span>Results</h2>
            <Table
              head={['Term', 'b', 'SE', '95% CI', 'p', 'β']}
              hl={[1]}
              rows={d.ols.coefs.map((x) => [
                x.term, f3(x.b), f3(x.se), `[${f2(x.lo)}, ${f2(x.hi)}]`,
                <span className={x.p < 0.05 ? 'sig' : 'ns'}>{pval(x.p)}</span>,
                x.term === 'Intercept' ? '—' : f2(x.beta),
              ])}
            />
            <p className="muted small">
              n = {d.n_men}, R² = {r2(d.ols.r2)}, adjusted R² = {r2(d.ols.adj_r2)}. β = standardised coefficient.
            </p>

            <p>
              <strong>Hostile sexism is the clear predictor.</strong> For a man of average sociosexuality,
              each extra point of hostile sexism goes with {f2(H.b)} more put-downs of women (95% CI {f2(H.lo)} to {f2(H.hi)}).
              In standardised terms that is a moderate effect, β = {r2(H.beta)}. Sociosexuality’s
              effect (b = {f2(S.b)}, p = {pval(S.p)}) and the interaction (b = {f2(X.b)}, p = {pval(X.p)}) are
              both small and not statistically significant.
            </p>

            <figure>
              <div className="fig-card">
                <p className="fig-title">Predicted derogation rises with hostile sexism at every level of sociosexuality</p>
                <p className="fig-sub">Model predictions with 95% confidence bands. Hover for values.</p>
                <PredictionChart lines={d.lines} points={d.points} />
              </div>
              <figcaption>
                At average sociosexuality, predicted derogation climbs from {f2(lineLo)} put-downs at the lowest hostile
                sexism to {f2(lineHi)} at the highest. The three lines are nearly parallel and their bands overlap: there is no reliable interaction.
              </figcaption>
            </figure>

            <h3>Partial derivatives</h3>
            <p>
              The slope of hostile sexism, dD/dH, evaluated at low, average and high sociosexuality. It flattens
              slightly as sociosexuality rises ({f2(d.slopes[0].est)} → {f2(d.slopes[2].est)}), but it stays clearly
              above zero throughout and the difference is within chance. At average hostile sexism,
              dD/dSOI = {f2(d.dSOI.est)} [{f2(d.dSOI.lo)}, {f2(d.dSOI.hi)}].
            </p>
            <figure>
              <div className="fig-card">
                <p className="fig-title">Effect of one point of hostile sexism on derogation</p>
                <p className="fig-sub">Estimate and 95% CI (HC3). The dashed line is no effect.</p>
                <ForestChart
                  rows={[
                    ...d.slopes.map((s, i) => ({ ...s, label: `dD/dH, ${s.label}`, color: Object.values(SOI_COLORS)[i] })),
                    { ...d.dSOI, label: 'dD/dSOI, average H' },
                  ]}
                  domain={[-0.1, 0.6]}
                  ticks={[-0.1, 0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6]}
                  xLabel="Change in derogation (put-downs) per 1-point increase"
                />
              </div>
              <details className="tableview">
                <summary>Show as a table</summary>
                <Table
                  head={['Derivative', 'Estimate', 'SE', '95% CI', 'p']}
                  rows={[...d.slopes.map((s) => [`dD/dH at ${s.label}`, f3(s.est), f3(s.se), `[${f2(s.lo)}, ${f2(s.hi)}]`, pval(s.p)]),
                    ['dD/dSOI at average H', f3(d.dSOI.est), f3(d.dSOI.se), `[${f2(d.dSOI.lo)}, ${f2(d.dSOI.hi)}]`, pval(d.dSOI.p)]]}
                />
              </details>
            </figure>

            <h3>Checking the assumptions</h3>
            <p>
              Derogation is a count, and {Math.round(d.diag.pct_zero * 100)}% of men scored zero. It is
              skewed ({f2(d.diag.skew_D)}), and the model’s residuals are not normal (Shapiro–Wilk p {pval(d.diag.shapiro_p)}).
              The robust standard errors deal with uneven spread, but to make sure the conclusion doesn’t
              depend on treating a skewed count as continuous, the same model was refitted as a
              logistic regression of <em>any</em> derogation (yes/no).
            </p>
            <figure>
              <div className="fig-card">
                <p className="fig-title">Logistic model: odds of any derogation</p>
                <p className="fig-sub">Odds ratio per 1-point increase, 95% CI (robust HC1), log scale. 1 = no effect.</p>
                <ForestChart
                  rows={d.logit.coefs.filter((x) => x.term !== 'Intercept').map((x) => ({ label: x.term, est: x.or, lo: x.lo, hi: x.hi, p: x.p }))}
                  domain={[0.7, 2.6]}
                  ticks={[0.8, 1, 1.25, 1.5, 2, 2.5]}
                  log
                  ref0={1}
                  fmt={f2}
                  xLabel="Odds ratio (log scale)"
                />
              </div>
            </figure>
            <p>
              It agrees. Each point of hostile sexism multiplies the odds of any derogation by {f2(lg['Hostile sexism'].or)} (95% CI {f2(lg['Hostile sexism'].lo)}–{f2(lg['Hostile sexism'].hi)}),
              about 12.5 percentage points. Sociosexuality (OR {f2(lg['Sociosexuality'].or)}, p = {pval(lg['Sociosexuality'].p)}) and
              the interaction (p = {pval(lg['H × SOI'].p)}) are again not significant, and every coefficient has the same sign in both models.
            </p>
          </section>

          {/* ------------------------------------------------ CONCLUSION */}
          <section id="conclusion">
            <h2><span className="num">04</span>Conclusion</h2>
            <div className="conclusion">
              <p className="big">
                Men who hold more hostile attitudes toward women report putting women down more often.
                How open they are to casual sex makes little difference.
              </p>
              <ol className="findings">
                <li><span className="n">1</span><span><strong>Hostile sexism matters.</strong> Each point on the 1–6 scale goes with about a third more put-downs; across the full range, predicted derogation rises from about {lineLo.toFixed(1)} to {lineHi.toFixed(1)}.</span></li>
                <li><span className="n">2</span><span><strong>Sociosexuality doesn’t add much.</strong> Its effect is small and not significant once hostile sexism is accounted for.</span></li>
                <li><span className="n">3</span><span><strong>There is no interaction.</strong> The hostile sexism effect holds at low, average and high sociosexuality.</span></li>
                <li><span className="n">4</span><span><strong>Most of the picture is missing.</strong> Together the predictors explain about {Math.round(d.ols.r2 * 100)}% of the differences between men.</span></li>
                <li><span className="n">5</span><span><strong>The result is robust.</strong> A linear and a logistic model give the same answer.</span></li>
              </ol>
            </div>

            <h3>Limitations</h3>
            <div className="limits">
              <div><b>Self-report</b><p>Men may under-report behaviour they see as unacceptable, so derogation is probably underestimated.</p></div>
              <div><b>Cross-sectional, so not causal</b><p>Attitudes and behaviour were measured at once. Derogating could harden attitudes, or a third factor could drive both.</p></div>
              <div><b>Young UK sample</b><p>Men aged {d.age_min}–{d.age_max}, almost all living in the UK. Results may not hold elsewhere.</p></div>
              <div><b>Sample size</b><p>With {d.n_men} men, small effects can be missed. The null results for sociosexuality are weak evidence, not proof of no effect.</p></div>
              <div><b>Coarse outcome</b><p>Four yes/no items, with no record of how often each behaviour happened.</p></div>
            </div>
          </section>

          {/* ------------------------------------------------ TERMINAL */}
          <section id="run">
            <h2><span className="num">05</span>Run it yourself</h2>
            <p>
              This terminal runs the real analysis in Python inside your browser, using the original data.
              Click the blue command or type it. The first run downloads the Python runtime and
              statistics libraries (about 30 MB), so give it a moment.
            </p>
            <Terminal />
            <p className="muted small">
              Powered by Pyodide (CPython compiled to WebAssembly) with pandas, SciPy and statsmodels.
              Your results should match the tables above exactly.
            </p>
          </section>
        </div>

        <footer className="col">
          <p>Analysis and website by <strong style={{ color: 'var(--ink-2)', fontWeight: 500 }}>Ryan Bantu</strong>.</p>
          <p><strong style={{ color: 'var(--ink-2)', fontWeight: 500 }}>Data source</strong></p>
          <p className="cite">
            Leigh, Shonagh (2024). “Same and Opposite Sex Harassment dataset.” Mendeley Data, V1.{' '}
            doi: <a href={DOI}>10.17632/vbx69szjng.1</a>
          </p>
          <p>
            Data used under the <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0 licence</a>.
            The site includes only the item-level columns used in this model. This is an independent
            secondary analysis and is not affiliated with the dataset’s author.
          </p>
        </footer>
      </main>
    </>
  )
}

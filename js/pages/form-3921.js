import { form3921 } from "../calc.js";
import { money, readNumber, readValue, wire, renderFootnote, esc, t, LOCALE } from "../ui.js";

renderFootnote("sources", ["form3921Boxes", "form6251Line2i", "isoRules"]);

const longDate = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString(LOCALE, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

wire("calc-form", () => {
  const r = form3921({
    grantDate: readValue("box1"),
    exerciseDate: readValue("box2"),
    box3: readNumber("box3"),
    box4: readNumber("box4"),
    box5: readNumber("box5"),
  });
  document.getElementById("results").innerHTML = `
    <h2>${t("AMT adjustment for {year} (Form 6251, line 2i)", { year: r.taxYear })}</h2>
    <p class="big owe">${money(r.amtAdjustment)}</p>
    <dl class="summary">
      <dt>${t("You paid (box 3 x box 5)")}</dt><dd>${money(r.exerciseCost)}</dd>
      <dt>${t("Value at exercise (box 4 x box 5)")}</dt><dd>${money(r.valueAtExercise)}</dd>
      <dt>${t("Cost basis for regular tax")}</dt><dd>${money(r.regularBasis)}</dd>
      <dt>${t("Cost basis for AMT")}</dt><dd>${money(r.amtBasis)}</dd>
      <dt>${t("First qualifying sale day")}</dt><dd>${esc(longDate(r.firstQualifyingDay))}</dd>
    </dl>
    <p>${t('To see whether this adjustment causes AMT, enter the same numbers in the <a href="iso-amt.html">ISO AMT estimator</a>.')}</p>`;
});

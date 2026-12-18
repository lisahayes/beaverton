(function () {
  'use strict';
  const gallonPerCubicFoot = 7.48052;
  const number = new Intl.NumberFormat('en-US', {maximumFractionDigits: 3});
  const dollars = new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD'});
  const format = value => value > 0 && value < .001 ? 'less than 0.001' : number.format(value);
  const seasonal = value => value === 'winter' ? 'If the observation was during a winter billing period, ask your own supplier how it handles sewer averaging or leak adjustments. No sewer effect is estimated here.' : value === 'other' ? 'Ask your own supplier about its bill and leak adjustment policy; this result makes no sewer or billing assumption.' : '';
  const yn = value => value === 'yes';
  function result(head, ...notes) { return {head, notes}; }
  function meter(values) {
    const earlier = Number(values.earlier), later = Number(values.later);
    const duration = Number(values.hours) + Number(values.minutes) / 60;
    if (duration <= 0) return result('Enter a positive time between observations.');
    if (later < earlier) return result('The later reading is lower.', 'Check dates, register units, rollover, replacement or transcription with your supplier. This comparison does not assume a rollover or subtract usage from a bill.');
    if (later === earlier) return result('No change was visible for this interval.', 'That does not rule out an intermittent, very small or separately metered loss.');
    const gallons = (later - earlier) * ({gal:1, cf:gallonPerCubicFoot, hcf:gallonPerCubicFoot * 100}[values.units]);
    const hourly = gallons / duration;
    return result(format(gallons) + ' gallons of observed change.', 'Average during this interval: ' + format(hourly) + ' gallons per hour.', 'If that pace continued for 24 hours: ' + format(hourly * 24) + ' gallons. This is a projection, not measured daily use. Check whether the interval included appliances, irrigation or shared use.', seasonal(values.season));
  }
  function cost(values) {
    const rate = values.rate === '' ? null : Number(values.rate);
    const dayPerFixture = values.kind === 'drip' ? Number(values.drips) * 1440 / 15140 : values.kind === 'toilet' ? Number(values.daily) : Number(values.hourly) * Number(values.dailyHours);
    const volume = dayPerFixture * Number(values.count), month = volume * 30;
    return result(format(volume) + ' gallons per day, ' + format(month) + ' in 30 days.',
      values.kind === 'drip' ? 'A drip count uses the original approximation of 15,140 small drops per US gallon and assumes the same pace all day. Real drop sizes and active time differ.' : 'The projection assumes the same duration and rate every day. Use separate calculations if fixtures or zones have different rates.',
      rate === null ? 'No water rate was entered. This is a volume estimate only.' : 'At your entered rate per CCF: ' + dollars.format(volume * rate / 748) + ' per day and ' + dollars.format(month * rate / 748) + ' for 30 days. Water volume charge only, excluding fixed charges, tier changes, sewer and repairs.', seasonal(values.season));
  }
  const waterClues = [['bill','higher billed use'],['sound','running-water sound'],['meter','meter movement']];
  const otherClues = [['warm','a warm floor spot'],['floor','damp or changed flooring'],['pressure','pressure changes'],['cracks','cracks or sticking doors'],['yard','a wet yard patch'],['age','previous supply-line work under the floor']];
  function slab(values) {
    const water = waterClues.filter(([key]) => yn(values[key])).map(x=>x[1]);
    const other = otherClues.filter(([key]) => yn(values[key])).map(x=>x[1]);
    if (!water.length && !other.length) return result('No reported yes answers.', 'These answers do not rule out a leak or confirm the floor is safe. Leave unknowns as unknown. If you have new or spreading damage, keep clear of the affected area and get help.');
    return result(water.length ? 'Check the reported water-use clues.' : 'The reported observations do not identify a source.',
      water.length ? 'Water-use clues reported: ' + water.join(', ') + '. Confirm intended use and exact timing before linking a meter change to any particular line.' : '',
      other.length ? 'Other observations: ' + other.join(', ') + '. These can also have causes unrelated to a pressurized slab line.' : '',
      'Do not open a slab based on a checklist. Report the history and, if it is safe and practical, verify what the meter did while connected equipment was idle.');
  }
  function spa(values) {
    const delta = Number(values.pool) - Number(values.reference);
    const headline = delta > .00001 ? 'The spa dropped ' + format(delta) + ' inches more than the reference.' : delta < -.00001 ? 'The spa dropped ' + format(-delta) + ' inches less than the reference.' : 'The reported drops are the same.';
    return result(headline,
      'Observation interval: ' + format(Number(values.hours)) + ' hours. This does not locate a leak or make the observations equivalent.',
      values.disturbance === 'yes' ? 'You reported a disturbance. Don’t use this interval alone to separate evaporation from a leak.' : values.disturbance === 'unknown' ? 'You do not know if the readings were disturbed. Confirm ownership, conditions and timing before trying to draw a conclusion.' : 'Different sun, wind, cover and water temperature can affect otherwise undisturbed observations.',
      values.usualSchedule === 'yes' ? 'Include the ordinary schedule if you discuss these readings with a provider.' : 'Make a note of changed or unknown equipment timing. Do not run wet or low-water equipment to repeat a comparison.');
  }
  const calculators = {meter, cost, slab, spa};
  for (const form of document.querySelectorAll('[data-pr-form]')) {
    const calculate = calculators[form.dataset.prForm];
    if (!calculate) continue;
    const output = form.querySelector('[role=status]');
    const show = function () {
      const chosen = form.elements.namedItem('kind');
      for (const item of form.querySelectorAll('[data-mode]')) {
        item.hidden = !item.dataset.mode.split(' ').includes(chosen.value);
        for (const control of item.querySelectorAll('input')) control.disabled = item.hidden;
      }
    };
    const clear = () => { output.replaceChildren(); output.hidden = true; };
    form.addEventListener('change', show); form.addEventListener('input', clear);
    form.addEventListener('reset', () => { clear(); queueMicrotask(show); });
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const answer = calculate(Object.fromEntries(new FormData(form)));
      const title = document.createElement('strong'); title.textContent = answer.head;
      output.replaceChildren(title);
      for (const text of answer.notes.filter(Boolean)) {const p = document.createElement('p'); p.textContent = text; output.appendChild(p);}
      output.hidden = false;
    });
    show();
  }
})();

(() => {
  'use strict';
  const by = id => document.getElementById(`lc-${id}`);
  const kinds = ['faucet', 'toilet', 'trickle', 'sprinkler'];
  const inputs = {faucet:'drips',toilet:'toilet',trickle:'trickle',sprinkler:'sprinkler'};
  const english = (n, max = 1) => n.toLocaleString('en-US',{maximumFractionDigits:max});
  const money = n => n.toLocaleString('en-US',{style:'currency',currency:'USD'});
  if (!by('run')) return;
  const switchInput = () => kinds.forEach(k => {by(`${k}-row`).hidden = by('type').value !== k;});
  by('type').addEventListener('change',switchInput);
  switchInput();
  document.querySelectorAll('[data-drips]').forEach(b => b.addEventListener('click', () => {by('drips').value = b.dataset.drips;}));
  function number(id){return by(id).value === '' ? NaN : Number(by(id).value);}
  function add(output, tag, content){const n=document.createElement(tag); n.textContent=content; output.append(n); return n;}
  by('run').addEventListener('click', () => {
    const output=by('out'), error=by('err'), k=by('type').value;
    output.replaceChildren();output.classList.remove('show');error.textContent='';error.classList.remove('show');
    const fail = text => {error.textContent=text;error.classList.add('show');};
    const v=number(inputs[k]);
    if (!(v>0) || !Number.isFinite(v)) {fail(k==='faucet'?'Enter drips per minute.':k==='toilet'?'Enter gallons per day.':'Enter gallons per hour.');return;}
    const rawCount=number('count'), count=(!Number.isFinite(rawCount)||rawCount<1)?1:rawCount;
    const daily=(k==='faucet'?v*1440/15140:k==='toilet'?v:v*24)*count;
    const monthly=daily*30.44, annual=daily*365, ccf=monthly/748;
    if (!Number.isFinite(monthly) || !Number.isFinite(annual)) {fail('Enter a smaller flow or fixture count.');return;}
    add(output,'h3','Estimated water loss');add(output,'p',`${english(daily)} gal/day`).className='big';
    add(output,'p',`About ${english(monthly,0)} gallons a month and ${english(annual,0)} gallons a year, or roughly ${english(annual/36,0)} bathtubs a year. One CCF is about 748 gallons.`);
    const rate=number('rate');
    if (by('rate').validity.badInput || (by('rate').value!=='' && (!Number.isFinite(rate)||rate<0||!Number.isFinite(ccf*rate)))) {
      fail('Enter a valid water rate of zero or more, or leave it blank.');
    } else if (by('rate').value !== '') {
      add(output,'p',`Estimated water-only cost: ${money(ccf*rate)} a month and ${money(annual/748*rate)} a year at ${money(rate)} per CCF.`);
    }
    output.classList.add('show');
  });
})();

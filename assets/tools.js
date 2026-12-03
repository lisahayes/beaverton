/* Beaverton leak tools. TVWD rates effective Nov 1, 2026 (tvwd.org/1195/Residential-Rates): bimonthly billing,
   Block 1 $10.69 per CCF up to 28 CCF per cycle, Block 2 $15.23 per CCF above 28. 1 CCF = 748 gallons. */
(function(){
  var B1=10.69, B2=15.23, CCF=748, DAYS=30.44;
  function $(id){return document.getElementById(id);}
  function num(id){var e=$(id);if(!e){return NaN;}var v=parseFloat(e.value);return isNaN(v)?NaN:v;}
  function money(v){return '$'+v.toFixed(2);}
  function fmt(v,d){return v.toLocaleString('en-US',{maximumFractionDigits:d===undefined?1:d});}
  function show(id,html){var e=$(id);e.innerHTML=html;e.classList.add('show');}
  function err(id,msg){var e=$(id);if(!e){return;}e.textContent=msg||'';if(msg){e.classList.add('show');}else{e.classList.remove('show');}}
  function rate(prefix){
    var p=$(prefix+'-provider');
    if(p&&p.value==='other'){var r=num(prefix+'-rate');return isNaN(r)||r<=0?null:{r:r,label:'your rate of '+money(r)+' per CCF',tvwd:false};}
    return {r:B1,label:"TVWD's Block 1 rate of $10.69 per CCF",tvwd:true};
  }
  function toggleRate(prefix){
    var p=$(prefix+'-provider'),row=$(prefix+'-rate-row');
    if(!p||!row){return;}
    var f=function(){row.style.display=p.value==='other'?'block':'none';};p.addEventListener('change',f);f();
  }
  function costLines(ccfMonth,rt,winter,sewerId,outdoor){
    var month=ccfMonth*rt.r, h='';
    h+='<p>Added water cost: about <strong>'+money(month)+' a month</strong> at '+rt.label+'.';
    if(rt.tvwd){h+=' TVWD bills every two months, so expect roughly <strong>'+money(month*2)+'</strong> extra on one bill.';
      if(ccfMonth*2>28){h+=' This leak alone passes 28 CCF a cycle, so part of it is billed at Block 2 ($15.23 per CCF) and the real cost is higher.';}}
    h+='</p>';
    var s=num(sewerId);
    if(outdoor){h+='<p>Water that soaks into the yard never reaches the sewer, so it does not raise a sewer usage charge.</p>';}
    else if(winter){
      if(!isNaN(s)&&s>0){h+='<p>Clean Water Services sets your sewer usage charge from November to April use. At '+money(s)+' per CCF, this leak could add about <strong>'+money(ccfMonth*s*12)+' a year</strong> in sewer charges.</p>';}
      else{h+='<p>It is November to April, the months Clean Water Services uses to set your sewer usage charge for the year. Enter the usage rate from your bill above to estimate that effect.</p>';}
    }else{h+='<p>Outside November to April, a leak does not change your sewer usage charge, which was set by last winter’s use.</p>';}
    return h;
  }
  /* 1. Meter test */
  if($('mt-run')){
    toggleRate('mt');
    $('mt-run').addEventListener('click',function(){
      err('mt-err','');
      var r1=num('mt-r1'),r2=num('mt-r2'),hrs=num('mt-hours'),mins=num('mt-mins'),unit=$('mt-unit').value;
      if(isNaN(r1)||isNaN(r2)){err('mt-err','Enter both meter readings.');return;}
      if(isNaN(hrs)){hrs=0;} if(isNaN(mins)){mins=0;}
      var hours=hrs+mins/60; if(hours<=0){err('mt-err','Enter how long you waited between readings.');return;}
      var gal=(r2-r1)*(unit==='cf'?7.48:1);
      if(gal<=0){show('mt-out','<h3>No flow recorded</h3><p>The meter did not move with everything off, so there is no steady supply-side leak right now. A toilet that leaks only after flushing, an irrigation valve, or a pipe that leaks only when hot water runs can still hide from this test. Repeat it over a longer window, or call <a href="tel:+15039743329">(503) 974-3329</a> if the bill keeps climbing.</p>');return;}
      var rt=rate('mt'); if(!rt){err('mt-err','Enter your water rate per CCF from your bill.');return;}
      var gph=gal/hours, gpd=gph*24, ccfm=gpd*DAYS/CCF, sev;
      if(gph<=1){sev='Small leak. Common causes are a dripping fixture, a worn toilet flapper or a weeping supply line. See <a href="/services/toilet-leak-detection-and-repair/">toilet leak detection</a> and <a href="/services/faucet-leak-detection-and-repair/">faucet leaks</a>.';}
      else if(gph<=8){sev='Moderate leak. A running toilet can pass this much. If every toilet checks out, the loss is in a pipe: see <a href="/services/pipe-leak-detection-and-repair/">pipe leak detection</a>.';}
      else if(gph<=40){sev='Large hidden leak. This points to a <a href="/services/slab-leak-detection-and-repair/">slab leak</a>, a <a href="/services/water-line-leak-detection-and-repair/">service line leak</a> or a crawl space supply line. Close the main valve between uses and call.';}
      else{sev='Severe flow. Close the main shutoff valve now, then call <a href="tel:+15039743329">(503) 974-3329</a>.';}
      show('mt-out','<h3>Measured loss</h3><p class="big">'+fmt(gph,2)+' gal/hr</p><p>That is '+fmt(gpd)+' gallons a day and about '+fmt(ccfm,2)+' CCF a month.</p>'+costLines(ccfm,rt,$('mt-winter').value==='yes','mt-sewer',false)+'<p>'+sev+'</p>');
    });
  }
  /* 2. Cost calculator (also used by the embed page) */
  if($('lc-run')){
    toggleRate('lc');
    var typeSel=$('lc-type');
    var sync=function(){['faucet','toilet','trickle','sprinkler'].forEach(function(t){var r=$('lc-'+t+'-row');if(r){r.style.display=typeSel.value===t?'block':'none';}});};
    typeSel.addEventListener('change',sync);sync();
    document.querySelectorAll('[data-drips]').forEach(function(b){b.addEventListener('click',function(){$('lc-drips').value=b.getAttribute('data-drips');});});
    $('lc-run').addEventListener('click',function(){
      err('lc-err','');
      var t=typeSel.value,gpd;
      if(t==='faucet'){var d=num('lc-drips');if(isNaN(d)||d<=0){err('lc-err','Enter drips per minute.');return;}gpd=d*1440/15140;}
      else if(t==='toilet'){gpd=num('lc-toilet');if(isNaN(gpd)||gpd<=0){err('lc-err','Enter gallons per day.');return;}}
      else{var g=num(t==='trickle'?'lc-trickle':'lc-sprinkler');if(isNaN(g)||g<=0){err('lc-err','Enter gallons per hour.');return;}gpd=g*24;}
      var n=num('lc-count');if(isNaN(n)||n<1){n=1;} gpd=gpd*n;
      var rt=rate('lc'); if(!rt){err('lc-err','Enter your water rate per CCF from your bill.');return;}
      var ccfm=gpd*DAYS/CCF;
      show('lc-out','<h3>Estimated waste</h3><p class="big">'+fmt(gpd)+' gal/day</p><p>About '+fmt(gpd*DAYS,0)+' gallons a month and '+fmt(gpd*365,0)+' a year, or roughly '+fmt(gpd*365/36,0)+' bathtubs.</p>'+costLines(ccfm,rt,$('lc-winter').value==='yes','lc-sewer',t==='sprinkler')+'<p>Estimate only. Check the rates printed on your own bill.</p>');
    });
  }
  /* 3. Slab leak risk checker: 9 weighted signs, 21 points maximum */
  if($('slab-form')){
    var boxes=document.querySelectorAll('#slab-form input[type=checkbox]');
    var calc=function(){
      var s=0;boxes.forEach(function(b){if(b.checked){s+=parseInt(b.getAttribute('data-w'),10);}});
      $('slab-score').textContent=s+' / 21';$('slab-bar').style.width=Math.round(s/21*100)+'%';
      var t;
      if(s<=2){t='<strong>Low risk.</strong> A slab leak is unlikely from these signs. Damp smells in a Beaverton house are often crawl space or exterior moisture. Run the <a href="/hidden-water-leak-detector/">meter test</a> if the bill is up.';}
      else if(s<=6){t='<strong>Moderate risk.</strong> Worth a professional check, mainly to separate a pipe leak from ground moisture.';}
      else if(s<=12){t='<strong>High risk.</strong> Several strong signs. Book acoustic or electronic detection before damage spreads under the floor.';}
      else{t='<strong>Very high risk.</strong> Strong signs of an active leak under the slab. If you hear water running with everything off, close the main and call <a href="tel:+15039743329">(503) 974-3329</a>.';}
      $('slab-band').innerHTML=t;
    };
    boxes.forEach(function(b){b.addEventListener('change',calc);});calc();
  }
  /* 4. Hot tub bucket test */
  if($('ht-run')){
    var sz=$('ht-size'),cr=$('ht-custom-row');
    var f=function(){cr.style.display=sz.value==='custom'?'block':'none';};sz.addEventListener('change',f);f();
    toggleRate('ht');
    $('ht-run').addEventListener('click',function(){
      err('ht-err','');
      var c=num('ht-bucket'),tub=num('ht-tub');
      if(isNaN(c)||isNaN(tub)||c<0||tub<0){err('ht-err','Enter both drops in inches (0 or more).');return;}
      var area={small:18,medium:28,large:35}[sz.value];
      if(sz.value==='custom'){var g=num('ht-gallons');if(isNaN(g)||g<=0){err('ht-err','Enter the tub capacity in gallons.');return;}area=g/7.5;}
      var leak=Math.max(0,tub-c),gpd=area*leak*0.6233,jets=$('ht-jets').value==='yes';
      var rt=rate('ht'); if(!rt){err('ht-err','Enter your water rate per CCF from your bill.');return;}
      var v;
      if(leak<=0){v='<h3>No leak beyond evaporation</h3><p>The tub dropped no more than the bucket. Covered tubs often lose 1 to 2 inches a week to evaporation, more on cold nights.</p>';}
      else if(leak<=0.25&&jets){v='<h3>Borderline</h3><p>Running jets add evaporation and splash. Repeat the test for a full day with the jets off.</p>';}
      else if(leak<=0.25){v='<h3>Small leak possible</h3><p>Check the pump unions, jet bodies and the waterline seal.</p>';}
      else{v='<h3>Leak likely</h3><p>The tub is losing water well beyond evaporation. See <a href="/services/hot-tub-and-spa-leak-detection-and-repair/">hot tub leak detection</a> or call <a href="tel:+15039743329">(503) 974-3329</a>.</p>';}
      if(leak>0){v+='<p class="big">'+fmt(gpd)+' gal/day</p><p>Refilling that costs about '+money(gpd*DAYS/CCF*rt.r)+' a month at '+rt.label+'.</p>';}
      show('ht-out',v);
    });
  }
})();

(() => {
  "use strict";

  const STORAGE_AIRCRAFT = "c172s-wb-aircraft-v1";
  const STORAGE_LOADING = "c172s-wb-loading-v1";
  const demo = structuredClone(window.DEMO_AIRCRAFT);

  const $ = id => document.getElementById(id);
  const n = id => {
    const v = parseFloat($(id).value);
    return Number.isFinite(v) ? v : 0;
  };
  const set = (id, value) => { $(id).value = value ?? ""; };

  let aircraft = loadAircraft();
  let loading = loadLoading();

  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

  function loadAircraft() {
    try {
      const raw = localStorage.getItem(STORAGE_AIRCRAFT);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return clone(demo);
  }

  function loadLoading() {
    try {
      const raw = localStorage.getItem(STORAGE_LOADING);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return {
      pilot: 80, frontPax: 0, rearPax1: 0, rearPax2: 0,
      baggage1: 0, baggage2: 0, fuelQty: 120,
      flightBurn: 35, taxiBurn: 3,
      flightRef: "", pic: "", preparedBy: ""
    };
  }

  function saveLoading() {
    const data = {};
    ["pilot","frontPax","rearPax1","rearPax2","baggage1","baggage2","fuelQty","flightBurn","taxiBurn"].forEach(k => data[k] = n(k));
    ["flightRef","pic","preparedBy"].forEach(k => data[k] = $(k).value);
    localStorage.setItem(STORAGE_LOADING, JSON.stringify(data));
  }

  function loadInputs() {
    set("emptyMass", aircraft.emptyMassKg);
    set("emptyCg", aircraft.emptyCgIn);
    Object.entries(loading).forEach(([k,v]) => {
      if ($(k)) set(k, v);
    });
    set("baggage1Arm", aircraft.stations.baggage1.armIn);
    set("baggage2Arm", aircraft.stations.baggage2.armIn);
    set("fuelDensity", aircraft.fuel.densityKgPerL);
    set("fuelArm", aircraft.stations.fuel.armIn);
  }

  function loadConfigInputs() {
    set("cfgRegistration", aircraft.registration);
    set("cfgType", aircraft.type);
    set("cfgEmptyMass", aircraft.emptyMassKg);
    set("cfgEmptyCg", aircraft.emptyCgIn);
    set("cfgRamp", aircraft.maxRampMassKg);
    set("cfgTakeoff", aircraft.maxTakeoffMassKg);
    set("cfgLanding", aircraft.maxLandingMassKg);
    set("cfgForwardLow", aircraft.cgEnvelope[0].cgIn);
    set("cfgForwardHigh", aircraft.cgEnvelope[2].cgIn);
    set("cfgAft", aircraft.cgEnvelope[3].cgIn);
    set("cfgPilotArm", aircraft.stations.pilot.armIn);
    set("cfgFrontArm", aircraft.stations.frontPax.armIn);
    set("cfgRear1Arm", aircraft.stations.rearPax1.armIn);
    set("cfgRear2Arm", aircraft.stations.rearPax2.armIn);
    set("cfgBag1Arm", aircraft.stations.baggage1.armIn);
    set("cfgBag2Arm", aircraft.stations.baggage2.armIn);
    set("cfgFuelArm", aircraft.stations.fuel.armIn);
    set("cfgFuelDensity", aircraft.fuel.densityKgPerL);
  }

  function readAircraftConfig() {
    const a = clone(aircraft);
    a.registration = $("cfgRegistration").value.trim() || "";
    a.type = $("cfgType").value.trim() || "";
    a.emptyMassKg = parseFloat($("cfgEmptyMass").value);
    a.emptyCgIn = parseFloat($("cfgEmptyCg").value);
    a.maxRampMassKg = parseFloat($("cfgRamp").value);
    a.maxTakeoffMassKg = parseFloat($("cfgTakeoff").value);
    a.maxLandingMassKg = parseFloat($("cfgLanding").value);

    const fl = parseFloat($("cfgForwardLow").value);
    const fh = parseFloat($("cfgForwardHigh").value);
    const aft = parseFloat($("cfgAft").value);
    const minW = 680.39;
    a.cgEnvelope = [
      {weightKg:minW, cgIn:fl}, {weightKg:884.51, cgIn:fl},
      {weightKg:a.maxTakeoffMassKg, cgIn:fh},
      {weightKg:a.maxTakeoffMassKg, cgIn:aft},
      {weightKg:minW, cgIn:aft}
    ];

    a.stations.pilot.armIn = parseFloat($("cfgPilotArm").value);
    a.stations.frontPax.armIn = parseFloat($("cfgFrontArm").value);
    a.stations.rearPax1.armIn = parseFloat($("cfgRear1Arm").value);
    a.stations.rearPax2.armIn = parseFloat($("cfgRear2Arm").value);
    a.stations.baggage1.armIn = parseFloat($("cfgBag1Arm").value);
    a.stations.baggage2.armIn = parseFloat($("cfgBag2Arm").value);
    a.stations.fuel.armIn = parseFloat($("cfgFuelArm").value);
    a.fuel.densityKgPerL = parseFloat($("cfgFuelDensity").value);
    a.demo = false;
    return a;
  }

  function validAircraft(a) {
    const required = [
      a.emptyMassKg,a.emptyCgIn,a.maxRampMassKg,a.maxTakeoffMassKg,a.maxLandingMassKg,
      a.stations.pilot.armIn,a.stations.frontPax.armIn,a.stations.rearPax1.armIn,
      a.stations.rearPax2.armIn,a.stations.baggage1.armIn,a.stations.baggage2.armIn,
      a.stations.fuel.armIn,a.fuel.densityKgPerL
    ];
    return Boolean(a.registration && a.type && required.every(Number.isFinite) &&
      a.maxTakeoffMassKg > 0 && a.maxLandingMassKg > 0 && a.maxRampMassKg > 0);
  }

  function station(label, mass, arm) {
    return {label, mass: Math.max(0, mass || 0), arm: arm || 0, moment: Math.max(0, mass || 0) * (arm || 0)};
  }

  function calculations() {
    const fuelMass = n("fuelQty") * n("fuelDensity");
    const fuelBurnPre = n("taxiBurn") * n("fuelDensity");
    const fuelBurnFlight = n("flightBurn") * n("fuelDensity");
    const fuelTakeoffMass = Math.max(0, fuelMass - fuelBurnPre);
    const fuelLandingMass = Math.max(0, fuelTakeoffMass - fuelBurnFlight);

    const common = [
      station("Empty aircraft", n("emptyMass"), n("emptyCg")),
      station("Pilot", n("pilot"), aircraft.stations.pilot.armIn),
      station("Front passenger", n("frontPax"), aircraft.stations.frontPax.armIn),
      station("Rear passenger 1", n("rearPax1"), aircraft.stations.rearPax1.armIn),
      station("Rear passenger 2", n("rearPax2"), aircraft.stations.rearPax2.armIn),
      station("Baggage Zone 1", n("baggage1"), n("baggage1Arm")),
      station("Baggage Zone 2", n("baggage2"), n("baggage2Arm"))
    ];

    function total(fm) {
      const rows = [...common, station("Fuel", fm, n("fuelArm"))];
      const mass = rows.reduce((s,r) => s + r.mass, 0);
      const moment = rows.reduce((s,r) => s + r.moment, 0);
      return {rows, mass, moment, cg: mass ? moment / mass : NaN};
    }

    const ramp = total(fuelMass);
    const takeoff = total(fuelTakeoffMass);
    const landing = total(fuelLandingMass);
    return {fuelMass, fuelTakeoffMass, fuelLandingMass, fuelBurnPre, fuelBurnFlight, ramp, takeoff, landing};
  }

  function forwardLimit(weight) {
    const w0 = 884.515;
    const wt = aircraft.maxTakeoffMassKg;
    const low = aircraft.cgEnvelope[0].cgIn;
    const high = aircraft.cgEnvelope[2].cgIn;
    if (weight <= w0) return low;
    if (weight >= wt) return high;
    return low + (high-low) * ((weight-w0)/(wt-w0));
  }

  function insideEnvelope(weight, cg) {
    if (!validAircraft(aircraft) || !Number.isFinite(weight) || !Number.isFinite(cg)) return false;
    const fwd = forwardLimit(weight);
    const aft = aircraft.cgEnvelope[3].cgIn;
    return weight >= aircraft.cgEnvelope[0].weightKg && weight <= aircraft.maxTakeoffMassKg && cg >= fwd && cg <= aft;
  }

  function checkLoadingLimit(rows) {
    const errors = [];
    const b1 = rows.find(r => r.label === "Baggage Zone 1")?.mass || 0;
    const b2 = rows.find(r => r.label === "Baggage Zone 2")?.mass || 0;
    const maxB1 = aircraft.stations.baggage1.maxMassKg ?? Infinity;
    const maxB2 = aircraft.stations.baggage2.maxMassKg ?? Infinity;
    if (b1 > maxB1 + 1e-9) errors.push(`Baggage Zone 1 exceeds ${fmt(maxB1)} kg.`);
    if (b2 > maxB2 + 1e-9) errors.push(`Baggage Zone 2 exceeds ${fmt(maxB2)} kg.`);
    if (b1 + b2 > 54.431 + 1e-9) errors.push("Combined baggage exceeds the demo 120 lb / 54.43 kg limit.");
    return errors;
  }

  function marginText(value, unit="kg") {
    return `${fmt(value)} ${unit}`;
  }

  function update() {
    saveLoading();
    const c = calculations();
    $("headerReg").textContent = aircraft.registration || "—";
    $("headerType").textContent = aircraft.type || "—";
    $("demoBadge").hidden = !aircraft.demo;
    $("globalNotice").hidden = !aircraft.demo;

    const r = c.ramp, t = c.takeoff, l = c.landing;
    $("rampMass").textContent = `${fmt(r.mass)} kg`;
    $("rampCg").textContent = Number.isFinite(r.cg) ? `${fmt(r.cg,1)} in` : "—";
    $("takeoffMass").textContent = `${fmt(t.mass)} kg`;
    $("takeoffCg").textContent = Number.isFinite(t.cg) ? `${fmt(t.cg,1)} in` : "—";
    $("landingMass").textContent = `${fmt(l.mass)} kg`;
    $("landingCg").textContent = Number.isFinite(l.cg) ? `${fmt(l.cg,1)} in` : "—";

    $("mtow").textContent = `${fmt(aircraft.maxTakeoffMassKg)} kg`;
    $("takeoffMargin").textContent = marginText(aircraft.maxTakeoffMassKg - t.mass);
    $("landingMargin").textContent = marginText(aircraft.maxLandingMassKg - l.mass);
    $("forwardLimit").textContent = `${fmt(forwardLimit(t.mass),1)} in @ TO`;
    $("aftLimit").textContent = `${fmt(aircraft.cgEnvelope[3].cgIn,1)} in`;
    $("cgMarginTakeoff").textContent = `${fmt(Math.min(t.cg-forwardLimit(t.mass), aircraft.cgEnvelope[3].cgIn-t.cg),1)} in`;
    $("cgMarginLanding").textContent = `${fmt(Math.min(l.cg-forwardLimit(l.mass), aircraft.cgEnvelope[3].cgIn-l.cg),1)} in`;

    const aircraftErrors = validAircraft(aircraft) ? [] : ["Aircraft configuration is incomplete or invalid."];
    const baggageErrors = checkLoadingLimit(t.rows);
    const statuses = [];
    if (t.mass > aircraft.maxTakeoffMassKg) statuses.push("MAXIMUM TAKEOFF MASS EXCEEDED");
    if (l.mass > aircraft.maxLandingMassKg) statuses.push("MAXIMUM LANDING MASS EXCEEDED");
    if (r.mass > aircraft.maxRampMassKg) statuses.push("MAXIMUM RAMP MASS EXCEEDED");
    if (t.cg < forwardLimit(t.mass)) statuses.push("FORWARD CG LIMIT EXCEEDED");
    if (t.cg > aircraft.cgEnvelope[3].cgIn) statuses.push("AFT CG LIMIT EXCEEDED");
    if (l.cg < forwardLimit(l.mass)) statuses.push("FORWARD CG LIMIT EXCEEDED — LANDING");
    if (l.cg > aircraft.cgEnvelope[3].cgIn) statuses.push("AFT CG LIMIT EXCEEDED — LANDING");
    const toInside = insideEnvelope(t.mass,t.cg);
    const landInside = insideEnvelope(l.mass,l.cg);
    if (!toInside) statuses.push("TAKEOFF POINT OUTSIDE DEFINED ENVELOPE");
    if (!landInside) statuses.push("LANDING POINT OUTSIDE DEFINED ENVELOPE");
    const allErrors = [...aircraftErrors,...baggageErrors,...statuses];

    const banner = $("statusBanner");
    banner.className = `status ${allErrors.length ? "invalid" : "valid"}`;
    $("statusDetail").textContent = allErrors.length
      ? allErrors.slice(0,3).join(" · ")
      : "Takeoff and landing loading are inside the defined envelope.";
    banner.querySelector(".status-icon").textContent = allErrors.length ? "!" : "✓";
    banner.querySelector("strong").textContent = allErrors.length
      ? `⚠ ${allErrors[0]}`
      : "✓ WITHIN WEIGHT & BALANCE LIMITS";

    renderTable(c);
    drawChart(c);
  }

  function renderTable(c) {
    const body = $("calcBody");
    body.innerHTML = "";
    const rows = c.takeoff.rows;
    rows.forEach(r => addRow(body, r));
    addRow(body, {label:"Takeoff total", mass:c.takeoff.mass, arm:null, moment:c.takeoff.moment, total:true});
    addRow(body, {label:"Landing fuel adjustment", mass:c.landing.fuelMass - c.takeoff.fuelTakeoffMass, arm:n("fuelArm"), moment:(c.landing.fuelMass-c.takeoff.fuelTakeoffMass)*n("fuelArm"), total:false});
    addRow(body, {label:"Landing total", mass:c.landing.mass, arm:null, moment:c.landing.moment, total:true});
  }

  function addRow(body, r) {
    const tr = document.createElement("tr");
    if (r.total) tr.style.fontWeight = "800";
    tr.innerHTML = `<td>${esc(r.label)}</td><td>${fmt(r.mass)}</td><td>${r.arm == null ? "—" : fmt(r.arm,1)}</td><td>${fmt(r.moment)}</td>`;
    body.appendChild(tr);
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }

  function fmt(x, digits=2) {
    if (!Number.isFinite(x)) return "—";
    return new Intl.NumberFormat("en-GB", {minimumFractionDigits:digits, maximumFractionDigits:digits}).format(x);
  }

  // ------------------------- SVG-free canvas graph -------------------------
  let chartState = null;

  function drawChart(c) {
    const canvas = $("envelopeCanvas");
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    const w = Math.max(320, rect.width);
    const h = Math.max(320, rect.height);
    canvas.width = Math.round(w*dpr);
    canvas.height = Math.round(h*dpr);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr,0,0,dpr,0,0);

    const pad = {l:58,r:22,t:24,b:48};
    const xmin = 34, xmax = 49;
    const ymin = 650, ymax = Math.max(1200, aircraft.maxRampMassKg + 50);
    const px = x => pad.l + (x-xmin)/(xmax-xmin)*(w-pad.l-pad.r);
    const py = y => h-pad.b - (y-ymin)/(ymax-ymin)*(h-pad.t-pad.b);

    ctx.clearRect(0,0,w,h);
    ctx.fillStyle = "#0b141d"; ctx.fillRect(0,0,w,h);

    // Grid and axes
    ctx.lineWidth=1; ctx.strokeStyle="#243542"; ctx.fillStyle="#7f94a2"; ctx.font="10px system-ui";
    for(let x=34;x<=48;x+=2){
      ctx.beginPath(); ctx.moveTo(px(x),pad.t); ctx.lineTo(px(x),h-pad.b); ctx.stroke();
      ctx.textAlign="center"; ctx.fillText(x.toFixed(0),px(x),h-pad.b+18);
    }
    const yStep = ymax > 1200 ? 100 : 100;
    for(let y=700;y<=ymax;y+=yStep){
      ctx.beginPath(); ctx.moveTo(pad.l,py(y)); ctx.lineTo(w-pad.r,py(y)); ctx.stroke();
      ctx.textAlign="right"; ctx.fillText(`${Math.round(y)} kg`,pad.l-8,py(y)+3);
    }
    ctx.strokeStyle="#6b7f8d"; ctx.beginPath(); ctx.moveTo(pad.l,pad.t); ctx.lineTo(pad.l,h-pad.b); ctx.lineTo(w-pad.r,h-pad.b); ctx.stroke();
    ctx.fillStyle="#aebdc6"; ctx.font="11px system-ui"; ctx.textAlign="center"; ctx.fillText("CG — inches aft of datum", (pad.l+w-pad.r)/2,h-10);
    ctx.save(); ctx.translate(13,(pad.t+h-pad.b)/2); ctx.rotate(-Math.PI/2); ctx.fillText("Weight",0,0); ctx.restore();

    // Envelope polygon
    const env = [
      [35,650],
      [35,884.515],
      [aircraft.maxTakeoffMassKg, forwardLimit(aircraft.maxTakeoffMassKg)],
      [aircraft.maxTakeoffMassKg, aircraft.cgEnvelope[3].cgIn],
      [35, aircraft.cgEnvelope[3].cgIn]
    ];
    ctx.beginPath();
    env.forEach(([x,y],i)=> i?ctx.lineTo(px(x),py(y)):ctx.moveTo(px(x),py(y)));
    ctx.closePath();
    ctx.fillStyle="rgba(82,209,139,.08)"; ctx.fill();
    ctx.strokeStyle="#52d18b"; ctx.lineWidth=2; ctx.stroke();

    // max weight dashed
    ctx.setLineDash([5,5]); ctx.strokeStyle="#f1b94b"; ctx.lineWidth=1.2;
    ctx.beginPath(); ctx.moveTo(px(35),py(aircraft.maxTakeoffMassKg)); ctx.lineTo(px(48.2),py(aircraft.maxTakeoffMassKg)); ctx.stroke();
    ctx.setLineDash([]);

    drawPoint(c.takeoff.cg,c.takeoff.mass,"TO","#66d3c6");
    drawPoint(c.landing.cg,c.landing.mass,"LDG","#78a8ff");

    chartState = {px,py,w,h,c};
  }

  function drawPoint(cg,weight,label,fill) {
    if(!Number.isFinite(cg)||!Number.isFinite(weight)||!chartState) return;
    const {px,py} = chartState;
    const ctx=$("envelopeCanvas").getContext("2d");
    const inside=insideEnvelope(weight,cg);
    ctx.beginPath(); ctx.arc(px(cg),py(weight),6,0,Math.PI*2);
    ctx.fillStyle=inside?fill:"#ef6b73"; ctx.fill();
    ctx.strokeStyle="#e9f2f6"; ctx.lineWidth=2; ctx.stroke();
    ctx.fillStyle="#dce8ee"; ctx.font="800 10px system-ui"; ctx.textAlign="left";
    ctx.fillText(label,px(cg)+10,py(weight)+4);
  }

  $("envelopeCanvas").addEventListener("mousemove", ev => {
    if(!chartState) return;
    const rect=$("envelopeCanvas").getBoundingClientRect();
    const x=ev.clientX-rect.left, y=ev.clientY-rect.top;
    const pts=[
      {label:"Takeoff",cg:chartState.c.takeoff.cg,weight:chartState.c.takeoff.mass},
      {label:"Landing",cg:chartState.c.landing.cg,weight:chartState.c.landing.mass}
    ];
    let near=null, dist=Infinity;
    pts.forEach(p=>{
      const d=Math.hypot(chartState.px(p.cg)-x,chartState.py(p.weight)-y);
      if(d<dist){dist=d;near=p;}
    });
    const tt=$("chartTooltip");
    if(near && dist<16){
      tt.hidden=false;
      tt.innerHTML=`<strong>${near.label}</strong><br>Weight: ${fmt(near.weight)} kg<br>CG: ${fmt(near.cg,2)} in`;
      tt.style.left=`${Math.min(x+12,rect.width-150)}px`;
      tt.style.top=`${Math.max(8,y-55)}px`;
    } else tt.hidden=true;
  });
  $("envelopeCanvas").addEventListener("mouseleave",()=> $("chartTooltip").hidden=true);
  window.addEventListener("resize",()=>drawChart(calculations()));

  function saveAircraft() {
    const a=readAircraftConfig();
    if(!validAircraft(a)) { alert("Please complete the aircraft configuration with valid values before saving."); return; }
    aircraft=a;
    localStorage.setItem(STORAGE_AIRCRAFT, JSON.stringify(aircraft));
    loadInputs();
    $("configSaved").hidden=false;
    setTimeout(()=> $("configSaved").hidden=true,1800);
    update();
  }

  function resetDemo() {
    if(!confirm("Replace the saved aircraft profile with the DEMO / EXAMPLE C172S configuration?")) return;
    aircraft=clone(demo);
    localStorage.setItem(STORAGE_AIRCRAFT, JSON.stringify(aircraft));
    loadConfigInputs(); loadInputs(); update();
  }

  function resetLoading() {
    if(!confirm("Reset the current loading inputs?")) return;
    loading={pilot:80,frontPax:0,rearPax1:0,rearPax2:0,baggage1:0,baggage2:0,fuelQty:120,flightBurn:35,taxiBurn:3,flightRef:"",pic:"",preparedBy:""};
    loadInputs(); update();
  }

  // ------------------------------ PDF ------------------------------
  function generatePDF() {
    const c=calculations();
    const {jsPDF}=window.jspdf;
    const doc=new jsPDF({orientation:"portrait",unit:"mm",format:"a4"});
    const margin=10, pageW=210;
    const ok=insideEnvelope(c.takeoff.mass,c.takeoff.cg)&&insideEnvelope(c.landing.mass,c.landing.cg)
      &&c.takeoff.mass<=aircraft.maxTakeoffMassKg&&c.landing.mass<=aircraft.maxLandingMassKg&&c.ramp.mass<=aircraft.maxRampMassKg;

    doc.setFillColor(10,18,25); doc.rect(0,0,210,297,"F");
    doc.setTextColor(237,244,248);
    doc.setFont("helvetica","bold"); doc.setFontSize(16); doc.text("C172S WEIGHT & BALANCE",margin,14);
    doc.setFontSize(8); doc.setTextColor(145,163,177); doc.text(`${aircraft.registration} · ${aircraft.type}`,margin,19);
    doc.text(new Date().toLocaleDateString("en-GB"),pageW-margin,14,{align:"right"});
    doc.setFillColor(ok?20:70, ok?72:25, ok?52:30); doc.roundedRect(145,22,55,11,2,2,"F");
    doc.setTextColor(255,255,255); doc.setFontSize(7); doc.text(ok?"WITHIN LIMITS":"CHECK LIMITS",172.5,29,{align:"center"});

    let y=39;
    sectionPDF(doc,"IDENTIFICATION",y); y+=5;
    doc.setTextColor(205,216,223); doc.setFont("helvetica","normal"); doc.setFontSize(7.5);
    doc.text(`Flight reference: ${$("flightRef").value||"—"}`,margin,y);
    doc.text(`PIC: ${$("pic").value||"—"}`,80,y);
    doc.text(`Prepared by: ${$("preparedBy").value||"—"}`,140,y); y+=7;

    sectionPDF(doc,"AIRCRAFT DATA",y); y+=5;
    const aircraftLines=[
      [`Empty mass`,`${fmt(aircraft.emptyMassKg)} kg`,`Empty CG`,`${fmt(aircraft.emptyCgIn,2)} in`],
      [`Max ramp`,`${fmt(aircraft.maxRampMassKg)} kg`,`MTOW`,`${fmt(aircraft.maxTakeoffMassKg)} kg`],
      [`Max landing`,`${fmt(aircraft.maxLandingMassKg)} kg`,`CG range`,`${fmt(forwardLimit(c.takeoff.mass),1)}–${fmt(aircraft.cgEnvelope[3].cgIn,1)} in`]
    ];
    doc.setFontSize(7.5);
    aircraftLines.forEach(row=>{doc.setTextColor(145,163,177);doc.text(row[0],margin,y);doc.setTextColor(230,238,243);doc.text(row[1],45,y);doc.setTextColor(145,163,177);doc.text(row[2],100,y);doc.setTextColor(230,238,243);doc.text(row[3],145,y);y+=5;});
    y+=3;

    sectionPDF(doc,"LOADING",y); y+=5;
    tableHeaderPDF(doc,margin,y); y+=4;
    c.takeoff.rows.forEach(r=>{
      doc.setFont("helvetica","normal"); doc.setFontSize(6.7); doc.setTextColor(215,225,231);
      doc.text(r.label,margin,y); doc.text(fmt(r.mass),83,y,{align:"right"}); doc.text(fmt(r.arm,1),125,y,{align:"right"}); doc.text(fmt(r.moment),178,y,{align:"right"}); y+=4;
    });
    doc.setDrawColor(55,70,82); doc.line(margin,y-2,200,y-2);
    doc.setFont("helvetica","bold"); doc.text("Takeoff total",margin,y+2); doc.text(fmt(c.takeoff.mass),83,y+2,{align:"right"}); doc.text(fmt(c.takeoff.moment),178,y+2,{align:"right"}); y+=8;

    sectionPDF(doc,"RESULTS & MARGINS",y); y+=5;
    const resultRows=[
      ["Ramp",`${fmt(c.ramp.mass)} kg`,`${fmt(c.ramp.cg,2)} in`],
      ["Takeoff",`${fmt(c.takeoff.mass)} kg`,`${fmt(c.takeoff.cg,2)} in`],
      ["Landing",`${fmt(c.landing.mass)} kg`,`${fmt(c.landing.cg,2)} in`],
      ["Fuel",`${fmt(n("fuelQty"),1)} L / ${fmt(c.fuelMass)} kg`,`Burn ${fmt(n("flightBurn"),1)} L`],
      ["TO mass margin",`${fmt(aircraft.maxTakeoffMassKg-c.takeoff.mass)} kg`,""],
      ["LDG mass margin",`${fmt(aircraft.maxLandingMassKg-c.landing.mass)} kg`,""],
      ["TO CG margin",`${fmt(Math.min(c.takeoff.cg-forwardLimit(c.takeoff.mass),aircraft.cgEnvelope[3].cgIn-c.takeoff.cg),2)} in`,""],
      ["LDG CG margin",`${fmt(Math.min(c.landing.cg-forwardLimit(c.landing.mass),aircraft.cgEnvelope[3].cgIn-c.landing.cg),2)} in`,""]
    ];
    resultRows.forEach(row=>{doc.setFont("helvetica","normal");doc.setFontSize(7);doc.setTextColor(145,163,177);doc.text(row[0],margin,y);doc.setTextColor(230,238,243);doc.text(row[1],85,y);doc.text(row[2],145,y);y+=4.5;});

    // Graph image from current canvas
    y+=2; sectionPDF(doc,"WEIGHT / CG ENVELOPE",y); y+=4;
    const img=$("envelopeCanvas").toDataURL("image/png");
    doc.addImage(img,"PNG",margin,y,190,74);
    y+=78;

    sectionPDF(doc,"VERIFICATION",y); y+=5;
    doc.setFontSize(7); doc.setTextColor(200,212,220);
    doc.text("Prepared by:",margin,y); doc.line(30,y+1,85,y+1);
    doc.text("PIC:",95,y); doc.line(106,y+1,150,y+1);
    doc.text("Date:",160,y); doc.line(173,y+1,200,y+1);
    y+=7;
    doc.setFontSize(6.3); doc.setTextColor(145,163,177);
    const disclaimer="This report is generated from the aircraft mass-and-balance data configured in this application. Verify all values against the applicable AFM/POH, aircraft Weight & Balance records, equipment configuration and operating limitations before flight.";
    doc.text(doc.splitTextToSize(disclaimer,190),margin,y);
    if(aircraft.demo){
      doc.setTextColor(241,185,75); doc.setFont("helvetica","bold"); doc.text("DEMO / EXAMPLE VALUES — NOT VALIDATED FOR CS-EAN",margin,291);
    }
    doc.save(`${aircraft.registration || "aircraft"}-weight-balance-${new Date().toISOString().slice(0,10)}.pdf`);
  }

  function sectionPDF(doc,title,y){
    doc.setDrawColor(39,55,70); doc.line(10,y-2,200,y-2);
    doc.setFont("helvetica","bold"); doc.setFontSize(7); doc.setTextColor(102,211,198); doc.text(title,10,y);
  }
  function tableHeaderPDF(doc,x,y){
    doc.setFont("helvetica","bold"); doc.setFontSize(6.5); doc.setTextColor(145,163,177);
    doc.text("ITEM",x,y); doc.text("MASS KG",83,y,{align:"right"}); doc.text("ARM IN",125,y,{align:"right"}); doc.text("MOMENT KG·IN",178,y,{align:"right"});
  }

  // Wire UI
  [
    "emptyMass","emptyCg","pilot","frontPax","rearPax1","rearPax2","baggage1","baggage2",
    "baggage1Arm","baggage2Arm","fuelQty","fuelDensity","fuelArm","flightBurn","taxiBurn",
    "flightRef","pic","preparedBy"
  ].forEach(id => $(id).addEventListener("input",update));

  $("saveAircraft").addEventListener("click",saveAircraft);
  $("resetDemo").addEventListener("click",resetDemo);
  $("resetLoading").addEventListener("click",resetLoading);
  $("editAircraft").addEventListener("click",()=> $("configSection").scrollIntoView({behavior:"smooth"}));
  $("generatePdf").addEventListener("click",generatePDF);

  loadInputs(); loadConfigInputs(); update();
})();

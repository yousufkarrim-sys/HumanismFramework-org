/* Humanism Ethical Engine: interactive guide.
   Follows the manuscript's procedure: Red Line check, then World, Community (every subgroup) and Self,
   each tested independently on benefit and on harm (severity, reversibility, scale, consent).
   The numeric weights below are a teaching aid. The framework itself does not prescribe a formula. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var BENEFIT_PTS = [0, 2, 5, 9];
  var SCALE_F = [1, 1.25, 1.5];
  var CONSENT_F = [1, 1.25, 1.5];
  var MIT_F = [1, 0.6, 0.25];
  var uid = 0;

  var OPTS = {
    benefit: [[0, "None"], [1, "Modest"], [2, "Substantial"], [3, "Major"]],
    severity: [[0, "No harm"], [1, "Inconvenience"], [2, "Reversible hardship"], [3, "Irreversible or catastrophic"]],
    reversibility: [[1, "Can be undone in days"], [2, "Takes years to undo"], [3, "Can never be undone"]],
    scale: [[1, "A few people or a small area"], [2, "Many people or a large area"], [3, "Very many people or a vast area"]],
    consent: [[1, "They agreed to it"], [2, "They had some say"], [3, "It is imposed on them"]],
    mitigation: [[0, "No repair planned"], [1, "Partly repaired or reduced"], [2, "Fully repaired, or left better than before"]],
    evidence: [["established", "Well established"], ["contested", "Contested or incomplete"]]
  };
  var LABELS = {
    benefit: "How strong is the benefit?", severity: "How severe is the harm?", reversibility: "Can the harm be undone?",
    scale: "How widely does it fall?", consent: "Did those who bear it have a say?",
    mitigation: "Will the harm be repaired by the proposer?", evidence: "How sure is the evidence?"
  };
  var ORDER = ["benefit", "severity", "reversibility", "scale", "consent", "mitigation", "evidence"];

  function sel(name, id, val) {
    var o = OPTS[name].map(function (p) {
      return '<option value="' + p[0] + '"' + (String(p[0]) === String(val) ? " selected" : "") + ">" + p[1] + "</option>";
    }).join("");
    return '<div><label for="' + id + '">' + LABELS[name] + '</label><select id="' + id + '" data-f="' + name + '">' + o + "</select></div>";
  }

  function partyFields(d) {
    var n = ++uid, h = (d.reason ? '<p class="hint ai-reason"><strong>AI suggestion:</strong> ' + esc(d.reason) + '</p>' : '') + '<div class="fgrid">';
    ORDER.forEach(function (k) { h += sel(k, "f" + n + k, d[k]); });
    h += "</div>";
    h += '<label class="check"><input type="checkbox" data-f="remedy" id="f' + n + 'remedy"' + (d.remedy ? " checked" : "") +
      '><span>A remedy has been agreed with the people affected, and they have consented to it</span></label>';
    return h;
  }

  function subHTML(d) {
    var n = uid + 1;
    return '<div class="sub" data-kind="community"><button type="button" class="linkbtn rm" aria-label="Remove this group">Remove</button>' +
      '<label for="g' + n + 'name">Who is this group?</label><input type="text" id="g' + n + 'name" data-f="name" value="' + (d.name || "").replace(/"/g, "&quot;") + '">' +
      partyFields(d) + "</div>";
  }

  var def = { benefit: 1, severity: 0, reversibility: 1, scale: 1, consent: 1, mitigation: 0, evidence: "established", remedy: false };
  function D(o) { var r = {}; for (var k in def) r[k] = def[k]; for (k in o) r[k] = o[k]; return r; }

  var PRESETS = {
    mine: {
      title: "A new mine beside a village",
      redline: [false, false, false],
      world: D({ benefit: 3, severity: 2, reversibility: 2, scale: 2, consent: 2, mitigation: 1, evidence: "contested" }),
      community: [
        D({ name: "Residents living beside the mine", benefit: 1, severity: 3, reversibility: 3, scale: 2, consent: 3, mitigation: 0 }),
        D({ name: "Workers who gain jobs", benefit: 3, severity: 0 })
      ],
      self: null
    },
    lane: {
      title: "Stopping in a traffic lane to drop off a passenger",
      redline: [false, false, false],
      world: D({ benefit: 0, severity: 0 }),
      community: [D({ name: "Drivers queued behind me", benefit: 0, severity: 1, reversibility: 1, scale: 2, consent: 3, mitigation: 0 })],
      self: D({ benefit: 2, severity: 0 })
    },
    party: {
      title: "Hosting a loud party until 2 a.m., with the neighbours warned",
      redline: [false, false, false],
      world: D({ benefit: 0, severity: 0 }),
      community: [
        D({ name: "Guests", benefit: 3, severity: 0 }),
        D({ name: "Neighbours on the street", benefit: 1, severity: 1, reversibility: 1, scale: 2, consent: 2, mitigation: 0 })
      ],
      self: null
    },
    solar: {
      title: "A solar farm on shared grazing land, with partial compensation",
      redline: [false, false, false],
      world: D({ benefit: 3, severity: 0 }),
      community: [
        D({ name: "Herders who lose some grazing land", benefit: 2, severity: 2, reversibility: 2, scale: 2, consent: 2, mitigation: 1 }),
        D({ name: "Households gaining cheaper power", benefit: 3, severity: 0 })
      ],
      self: null
    },
    park: {
      title: "Turning an unused lot into a public park, after a public vote",
      redline: [false, false, false],
      world: D({ benefit: 2, severity: 0 }),
      community: [D({ name: "Nearby residents", benefit: 3, severity: 1, reversibility: 1, scale: 1, consent: 1, mitigation: 0 })],
      self: null
    },
    road: {
      title: "Routing a new road around a wetland, at higher cost, with landowners paid by agreement",
      redline: [false, false, false],
      world: D({ benefit: 2, severity: 1, reversibility: 2, scale: 1, consent: 2, mitigation: 2 }),
      community: [
        D({ name: "Commuters", benefit: 3, severity: 1, reversibility: 1, scale: 2, consent: 2, mitigation: 0 }),
        D({ name: "Landowners whose land is crossed", benefit: 1, severity: 2, reversibility: 2, scale: 1, consent: 1, mitigation: 0, remedy: true })
      ],
      self: null
    }
  };

  function readParty(box) {
    var o = {};
    box.querySelectorAll("[data-f]").forEach(function (el) {
      var k = el.getAttribute("data-f");
      if (el.type === "checkbox") o[k] = el.checked;
      else if (k === "evidence" || k === "name") o[k] = el.value;
      else o[k] = Number(el.value);
    });
    return o;
  }

  function assess(p) {
    var sev = p.severity, remedy = !!p.remedy;
    var consent = remedy ? 1 : p.consent;
    var mit = remedy ? 2 : p.mitigation;
    var bp = BENEFIT_PTS[p.benefit];
    var h = sev === 0 ? 0 : sev * p.reversibility * SCALE_F[p.scale - 1] * CONSENT_F[consent - 1];
    var adj = h * MIT_F[mit];
    var status, why = [];
    if (adj === 0) {
      status = "green";
      why.push(sev === 0 ? "No harm identified." : "The harm is fully repaired.");
      if (bp === 0) why.push("There is also no benefit here, so check whether this group is affected at all.");
    } else if (bp >= 1.5 * adj) {
      status = "green"; why.push("Benefit clearly outweighs the remaining harm.");
    } else if (bp >= adj) {
      status = "amber"; why.push("Benefit only just outweighs the remaining harm. More mitigation is needed before this passes.");
    } else {
      status = "red"; why.push("The remaining harm outweighs the benefit.");
    }
    if (sev === 3) why.push("The harm is irreversible or catastrophic.");
    if (sev > 0 && !remedy && consent === 3) why.push("The harm is imposed without consent.");
    if (sev > 0 && !remedy && mit === 0) why.push("No repair is planned.");
    if (p.reversibility === 3 && sev >= 2 && p.evidence === "contested" && mit < 2) {
      why.push("Precautionary default: the harm is irreversible and the evidence is contested, so the harm-avoiding path applies.");
      if (mit === 0) status = "red"; else if (status === "green") status = "amber";
    }
    return { status: status, why: why, h: Math.round(adj * 10) / 10, b: bp };
  }

  var RANK = { green: 0, amber: 1, red: 2 };
  var NAME = { green: "Pass", amber: "Needs work", red: "Fails" };

  function run() {
    var rl = [].slice.call(document.querySelectorAll("[data-rl]")).map(function (c) { return c.checked; });
    var title = $("#decision").value.trim() || "This decision";
    var rows = [], overall = "green", redText = null;

    if (rl.some(Boolean)) {
      overall = "red";
      redText = "A Red Line is in play, so the decision cannot proceed as proposed. The Engine does not stop here. It first requires a genuine search for another path that reaches the same benefit without this harm, such as routing around the site or redesigning the process, even at greater cost. Only if no such path exists does the decision stay Red.";
    }

    var w = assess(readParty($("#worldBox")));
    rows.push({ gate: "World", r: w });
    overall = RANK[w.status] > RANK[overall] ? w.status : overall;

    document.querySelectorAll("#subs .sub").forEach(function (box) {
      var p = readParty(box), r = assess(p);
      rows.push({ gate: "Community: " + (p.name || "Unnamed group"), r: r });
      if (RANK[r.status] > RANK[overall]) overall = r.status;
    });

    if ($("#selfOn").checked) {
      var s = assess(readParty($("#selfBox")));
      rows.push({ gate: "Self", r: s });
      if (RANK[s.status] > RANK[overall]) overall = s.status;
    } else {
      rows.push({ gate: "Self", r: null });
    }

    var failing = rows.filter(function (x) { return x.r && x.r.status !== "green"; });
    var passing = rows.filter(function (x) { return x.r && x.r.status === "green"; });
    var head;
    if (overall === "green") head = "Green on self-assessment";
    else if (overall === "amber") head = "Amber: further mitigation needed";
    else head = "Red: does not proceed as proposed";

    var sentence;
    if (overall === "green") {
      sentence = "Every gate passes on its own terms. Under Humanism a Green rating is only earned after the full reasoning is published and the decision survives independent review.";
    } else {
      sentence = (passing.length ? "Passes at: " + passing.map(function (x) { return x.gate; }).join("; ") + ". " : "") +
        "Held back at: " + failing.map(function (x) { return x.gate; }).join("; ") + ". A strong result at one gate cannot make up for a failure at another.";
    }

    var html = '<h3><span class="light" aria-hidden="true"></span>' + head + "</h3><p>" + sentence + "</p>";
    if (redText) html += "<p><strong>Red Line.</strong> " + redText + "</p>";
    var txt = title + "\nResult: " + head + "\n" + (redText ? "Red Line: " + redText + "\n" : "");
    rows.forEach(function (x) {
      if (!x.r) { html += '<div class="gaterow"><span class="pill skip">Skipped</span><div><strong>Self</strong><br>No single individual is specifically implicated.</div></div>'; txt += "Self: skipped\n"; return; }
      html += '<div class="gaterow"><span class="pill ' + x.r.status + '">' + NAME[x.r.status] + "</span><div><strong>" + esc(x.gate) + "</strong><br>" +
        esc(x.r.why.join(" ")) + ' <span class="hint">(benefit points ' + x.r.b + ", remaining harm " + x.r.h + ")</span></div></div>";
      txt += x.gate + ": " + NAME[x.r.status] + ". " + x.r.why.join(" ") + "\n";
    });
    html += '<p class="hint">Next steps under the full procedure: publish this reasoning in full, route it to independent review that includes the affected groups, keep an appeal path open, and publish any dissent alongside the decision.</p>';
    html += '<p><button type="button" class="btn ghost" id="copyBtn">Copy summary</button> <span id="copyMsg" class="hint" role="status"></span></p>';

    var out = $("#result");
    out.className = "result " + overall;
    out.innerHTML = html;
    $("#copyBtn").addEventListener("click", function () {
      var m = $("#copyMsg");
      function fallback() {
        var ta = document.createElement("textarea"); ta.value = txt; document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); m.textContent = "Copied."; } catch (e) { m.textContent = "Select and copy the text above."; }
        document.body.removeChild(ta);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { m.textContent = "Copied."; }, fallback);
      else fallback();
    });
  }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function load(key) {
    var p = PRESETS[key];
    $("#decision").value = p.title;
    document.querySelectorAll("[data-rl]").forEach(function (c, i) { c.checked = p.redline[i]; });
    $("#worldBox").innerHTML = partyFields(p.world);
    $("#subs").innerHTML = p.community.map(subHTML).join("");
    $("#selfOn").checked = !!p.self;
    $("#selfBox").innerHTML = partyFields(p.self || def);
    $("#selfWrap").hidden = !p.self;
    run();
  }


  /* ---------- AI assistant: suggests the form values; the person checks and amends them ---------- */
  function clampInt(v, allowed, dflt) { v = Number(v); return allowed.indexOf(v) >= 0 ? v : dflt; }
  function cleanParty(p, name) {
    p = p || {};
    return D({
      name: String(name || "").slice(0, 80),
      benefit: clampInt(p.benefit, [0, 1, 2, 3], 1), severity: clampInt(p.severity, [0, 1, 2, 3], 0),
      reversibility: clampInt(p.reversibility, [1, 2, 3], 1), scale: clampInt(p.scale, [1, 2, 3], 1),
      consent: clampInt(p.consent, [1, 2, 3], 2), mitigation: clampInt(p.mitigation, [0, 1, 2], 0),
      evidence: p.evidence === "contested" ? "contested" : "established", remedy: !!p.remedy,
      reason: String(p.reason || "").slice(0, 300)
    });
  }
  function applyPrefill(data) {
    var rl = data.red_line || {};
    var flags = [!!rl.human_life, !!rl.animal_character, !!rl.sacred_site];
    document.querySelectorAll("[data-rl]").forEach(function (c, i) { c.checked = flags[i]; });
    $("#worldBox").innerHTML = partyFields(cleanParty(data.world));
    var groups = (Array.isArray(data.community) ? data.community : []).slice(0, 5);
    if (!groups.length) groups = [{ name: "People directly affected" }];
    $("#subs").innerHTML = groups.map(function (g) { return subHTML(cleanParty(g, g.name || "Affected group")); }).join("");
    var selfOn = !!(data.self_implicated && data.self);
    $("#selfOn").checked = selfOn;
    $("#selfBox").innerHTML = partyFields(selfOn ? cleanParty(data.self) : def);
    $("#selfWrap").hidden = !selfOn;
    var out = $("#result"); out.className = "result"; out.innerHTML = "";
    var note = $("#aiNote"), h = "<strong>Please check these suggestions.</strong> AI filled in the fields below from your description. It can get things wrong or miss context, so read each one, change anything you disagree with, then press <em>Run the Engine</em>.";
    if (data.decision_summary) h += "<br><br><strong>How the AI understood the decision:</strong> " + esc(String(data.decision_summary).slice(0, 300));
    var as = (Array.isArray(data.assumptions) ? data.assumptions : []).slice(0, 6);
    if (as.length) h += "<br><br><strong>Things the AI assumed because your description did not say:</strong><ul>" + as.map(function (a) { return "<li>" + esc(String(a).slice(0, 200)) + "</li>"; }).join("") + "</ul>";
    if (flags.some(Boolean)) h += "<br><strong>Red Line:</strong> the AI ticked a Red Line box" + (rl.reason ? " (" + esc(String(rl.reason).slice(0, 250)) + ")" : "") + ". Untick it if you think that is wrong.";
    note.innerHTML = h; note.hidden = false; note.focus();
    note.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  function initAI() {
    var endpoint = (window.HUMANISM_AI_ENDPOINT || "").trim();
    var panel = $("#aiPanel");
    if (!panel || !endpoint) return;
    panel.hidden = false;
    var btn = $("#aiBtn"), msg = $("#aiMsg");
    btn.addEventListener("click", function () {
      var text = $("#decision").value.trim();
      if (text.length < 8) { msg.textContent = "Describe the decision in a sentence or two first."; $("#decision").focus(); return; }
      btn.disabled = true; msg.textContent = "Thinking it through…";
      var ctl = ("AbortController" in window) ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 30000);
      fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ decision: text }), signal: ctl ? ctl.signal : undefined })
        .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
        .then(function (res) {
          if (res && res.ok && res.data) { applyPrefill(res.data); msg.textContent = "Suggestions added below."; }
          else msg.textContent = (res && res.error) || "The AI assistant is not available right now. You can fill in the fields by hand.";
        })
        .catch(function () { msg.textContent = "The AI assistant is not available right now. You can fill in the fields by hand."; })
        .then(function () { clearTimeout(timer); btn.disabled = false; });
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (!$("#engineTool")) return;
    initAI();
    document.querySelectorAll("[data-preset]").forEach(function (b) { b.addEventListener("click", function () { load(b.getAttribute("data-preset")); }); });
    $("#addSub").addEventListener("click", function () {
      $("#subs").insertAdjacentHTML("beforeend", subHTML(D({ name: "" })));
      var last = $("#subs").lastElementChild; $("input[type=text]", last).focus();
    });
    $("#subs").addEventListener("click", function (e) {
      if (e.target.classList.contains("rm")) { var s = e.target.closest(".sub"); if (document.querySelectorAll("#subs .sub").length > 1) s.remove(); }
    });
    $("#selfOn").addEventListener("change", function () { $("#selfWrap").hidden = !this.checked; });
    $("#runBtn").addEventListener("click", run);
    $("#engineTool").addEventListener("submit", function (e) { e.preventDefault(); run(); });
    load("mine");
  });
})();

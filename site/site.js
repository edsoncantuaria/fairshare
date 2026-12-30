// Demo interativa (netting real), troca de idioma e entrada das seções.
(() => {
  const T = {
    en: { title: "Pario — split the trip, settle with the fewest transfers", openApp: "Open app", openPario: "Open Pario", eyebrow: "OFFLINE · NO ACCOUNT", h1: "Split the trip. Settle with the fewest transfers.", lead: "Add who paid and who joined. Pario nets every debt and suggests the smallest set of payments that evens everything out.", demoHint: "Toggle expenses and watch the transfers change.", settled: "All settled", dinner: "Dinner", taxi: "Taxi", museum: "Museum", groceries: "Groceries", coffee: "Coffee", boat: "Boat", privacy: "No sign-up, no server, no tracking. Moving a trip to another device is a JSON file, previewed and confirmed before import. Pario never moves money.", ctaTitle: "Next trip, no spreadsheet.", navStory: "Story", navSimulator: "Simulator", navPrivacy: "Privacy", trySim: "Try the simulator", fact1: "Zero account", fact2: "Integer cents", fact3: "100% offline", demoTitle: "Lisbon Weekend · 4 travelers", directTitle: "Direct debts", minTitle: "Pario minimum transfers", c1t: "Capture every stop in two steps", c1: "Amount and details first, then the split: equal, by parts, by amounts or by percentages.", c2t: "Offset every debt automatically", c2: "Balances are netted before any payment is suggested, with exact money in integer minor units.", c3t: "Share verifiable receipts offline", c3: "Each receipt carries an integrity code and a 7-day validity, and asks to confirm the receiver before copying.", source: "source" },
    pt: { title: "Pario — divida a viagem com o mínimo de transferências", openApp: "Abrir app", openPario: "Abrir o Pario", eyebrow: "OFFLINE · SEM CONTA", h1: "Divida a viagem. Acerte com o mínimo de transferências.", lead: "Registre quem pagou e quem participou. O Pario compensa as dívidas e sugere o menor conjunto de pagamentos que zera tudo.", demoHint: "Ligue e desligue gastos e veja as transferências mudarem.", settled: "Tudo quitado", dinner: "Jantar", taxi: "Táxi", museum: "Museu", groceries: "Mercado", coffee: "Café", boat: "Barco", privacy: "Sem cadastro, sem servidor, sem rastreamento. Levar uma viagem para outro aparelho é um arquivo JSON, com prévia e confirmação antes de importar. O Pario não movimenta dinheiro.", ctaTitle: "Na próxima viagem, sem planilha.", navStory: "História", navSimulator: "Simulador", navPrivacy: "Privacidade", trySim: "Testar o simulador", fact1: "Zero conta", fact2: "Centavos inteiros", fact3: "100% offline", demoTitle: "Fim de semana em Lisboa · 4 viajantes", directTitle: "Dívidas diretas", minTitle: "Transferências mínimas do Pario", c1t: "Registre cada parada em dois passos", c1: "Primeiro valor e detalhes, depois a divisão: igual, por partes, por valores ou por percentuais.", c2t: "Compense todas as dívidas automaticamente", c2: "Os saldos são compensados antes de sugerir pagamentos, com dinheiro exato em unidades inteiras.", c3t: "Compartilhe comprovantes verificáveis offline", c3: "Cada comprovante tem código de integridade, validade de 7 dias e pede a confirmação do recebedor antes da cópia.", source: "código" },
    es: { title: "Pario — divide el viaje con las menos transferencias", openApp: "Abrir app", openPario: "Abrir Pario", eyebrow: "SIN CONEXIÓN · SIN CUENTA", h1: "Divide el viaje. Salda con las menos transferencias.", lead: "Anota quién pagó y quién participó. Pario compensa las deudas y sugiere el menor conjunto de pagos que lo deja todo a cero.", demoHint: "Activa o quita gastos y observa cómo cambian las transferencias.", settled: "Todo saldado", dinner: "Cena", taxi: "Taxi", museum: "Museo", groceries: "Súper", coffee: "Café", boat: "Barco", privacy: "Sin registro, sin servidor, sin rastreo. Llevar un viaje a otro dispositivo es un archivo JSON, con vista previa y confirmación antes de importar. Pario no mueve dinero.", ctaTitle: "El próximo viaje, sin hoja de cálculo.", navStory: "Historia", navSimulator: "Simulador", navPrivacy: "Privacidad", trySim: "Probar el simulador", fact1: "Cero cuentas", fact2: "Céntimos enteros", fact3: "100% sin conexión", demoTitle: "Fin de semana en Lisboa · 4 viajeros", directTitle: "Deudas directas", minTitle: "Transferencias mínimas de Pario", c1t: "Anota cada parada en dos pasos", c1: "Primero importe y detalles, después la división: igual, por partes, por importes o por porcentajes.", c2t: "Compensa todas las deudas automáticamente", c2: "Los saldos se compensan antes de sugerir pagos, con dinero exacto en unidades enteras.", c3t: "Comparte comprobantes verificables sin conexión", c3: "Cada comprobante lleva código de integridad, validez de 7 días y pide confirmar al receptor antes de copiar.", source: "código" },
  };
  const PEOPLE = ["Alice", "Bob", "Cara", "Dan"];
  // Cotas em centavos de euro, na ordem de PEOPLE.
  const EXPENSES = [
    { key: "dinner", payer: 0, shares: [3000, 3000, 3000, 3000] },
    { key: "taxi", payer: 1, shares: [1000, 1000, 1000, 1000] },
    { key: "museum", payer: 2, shares: [1350, 1350, 1350, 1350] },
    { key: "groceries", payer: 3, shares: [3000, 1500, 1500, 3000] },
    { key: "coffee", payer: 0, shares: [500, 500, 500, 500] },
    { key: "boat", payer: 1, shares: [2500, 2500, 2500, 2500] },
  ];
  const active = new Set(EXPENSES.map((e) => e.key));
  const $ = (id) => document.getElementById(id);
  const euro = (cents) => `€ ${(cents / 100).toLocaleString(document.documentElement.lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  let lang = (navigator.language || "en").slice(0, 2);
  if (!T[lang]) lang = "en";

  // Maior devedor paga o maior credor até todos zerarem.
  function settle(net) {
    const left = net.map((value, person) => ({ person, value }));
    const transfers = [];
    for (;;) {
      const from = left.reduce((a, b) => (b.value < a.value ? b : a));
      const to = left.reduce((a, b) => (b.value > a.value ? b : a));
      const amount = Math.min(-from.value, to.value);
      if (amount <= 0) return transfers;
      from.value += amount;
      to.value -= amount;
      transfers.push({ from: from.person, to: to.person, amount });
    }
  }

  function row(left, right, className) {
    const li = document.createElement("li");
    if (className) li.className = className;
    for (const text of right === undefined ? [left] : [left, right]) {
      const span = document.createElement("span");
      span.textContent = text;
      li.append(span);
    }
    return li;
  }

  const route = (from, to) => `${PEOPLE[from]} → ${PEOPLE[to]}`;

  function renderDemo() {
    const net = PEOPLE.map(() => 0);
    const direct = [];
    let total = 0;
    for (const e of EXPENSES.filter((x) => active.has(x.key))) {
      e.shares.forEach((share, person) => {
        total += share;
        net[person] -= share;
        net[e.payer] += share;
        if (person !== e.payer) direct.push(row(`${T[lang][e.key]} · ${route(person, e.payer)}`, euro(share)));
      });
    }
    const transfers = settle(net).map((tr) => row(route(tr.from, tr.to), euro(tr.amount)));
    $("total").textContent = euro(total);
    $("debts").textContent = direct.length;
    $("moves").textContent = transfers.length;
    $("direct").replaceChildren(...direct);
    $("transfers").replaceChildren(...(transfers.length ? transfers : [row(T[lang].settled, undefined, "settled")]));
  }

  const chips = EXPENSES.map((e) => {
    const button = document.createElement("button");
    button.type = "button";
    button.addEventListener("click", () => {
      if (!active.delete(e.key)) active.add(e.key);
      button.setAttribute("aria-pressed", String(active.has(e.key)));
      renderDemo();
    });
    button.setAttribute("aria-pressed", "true");
    $("chips").append(button);
    return { button, key: e.key };
  });

  function render() {
    document.documentElement.lang = lang === "pt" ? "pt-BR" : lang;
    document.title = T[lang].title;
    document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = T[lang][el.dataset.i18n]; });
    document.querySelectorAll(".langs button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
    chips.forEach(({ button, key }) => { button.textContent = T[lang][key]; });
    renderDemo();
  }

  document.querySelectorAll(".langs button").forEach((b) => b.addEventListener("click", () => { lang = b.dataset.lang; render(); }));
  render();

  const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("on"); io.unobserve(e.target); } }), { threshold: 0.1 });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
})();

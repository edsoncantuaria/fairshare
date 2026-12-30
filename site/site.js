// Demo interativa (netting real), troca de idioma e entrada das seções.
(() => {
  const T = {
    en: { title: "Pario — split the trip, settle with the fewest transfers", navHow: "How it works", navFeatures: "Features", navPrivacy: "Offline & Privacy", openApp: "Open app", openPario: "Open Pario", eyebrow: "OFFLINE · NO ACCOUNT", h1: "Split the trip. Settle with the fewest transfers.", lead: "Add who paid and who joined. Pario nets every debt and suggests the smallest set of payments that evens everything out.", demoTitle: "LISBON WEEKEND · 4 TRAVELERS", demoHint: "Toggle expenses and watch the transfers change.", debts: "direct debts", moves: "transfers", settled: "All settled", dinner: "Dinner", taxi: "Taxi", museum: "Museum", groceries: "Groceries", coffee: "Coffee", boat: "Boat", s1: "Create a trip and add the travelers.", s2: "Record each expense in two steps: details, then split.", s3: "Settle: check the suggested transfers and mark each as paid.", p1t: "Minimum transfers", p1: "Balances are netted before any payment is suggested. Exact money in integer minor units.", p2t: "Works offline", p2: "Trips, expenses and exchange rates live on the device. No connection required to record or settle.", p3t: "Verifiable settlements", p3: "Each receipt carries an integrity code and a 7-day validity, and asks to confirm the receiver before copying.", privacy: "No sign-up, no server, no tracking. Moving a trip to another device is a JSON file, previewed and confirmed before import. Pario never moves money.", ctaTitle: "Next trip, no spreadsheet.", source: "source" },
    pt: { title: "Pario — divida a viagem com o mínimo de transferências", navHow: "Como funciona", navFeatures: "Recursos", navPrivacy: "Offline e privacidade", openApp: "Abrir app", openPario: "Abrir o Pario", eyebrow: "OFFLINE · SEM CONTA", h1: "Divida a viagem. Acerte com o mínimo de transferências.", lead: "Registre quem pagou e quem participou. O Pario compensa as dívidas e sugere o menor conjunto de pagamentos que zera tudo.", demoTitle: "FIM DE SEMANA EM LISBOA · 4 VIAJANTES", demoHint: "Ligue e desligue gastos e veja as transferências mudarem.", debts: "dívidas diretas", moves: "transferências", settled: "Tudo quitado", dinner: "Jantar", taxi: "Táxi", museum: "Museu", groceries: "Mercado", coffee: "Café", boat: "Barco", s1: "Crie a viagem e adicione os viajantes.", s2: "Lance cada gasto em dois passos: detalhes e divisão.", s3: "Acerte: confira as transferências sugeridas e marque cada uma como paga.", p1t: "Mínimo de transferências", p1: "Os saldos são compensados antes de sugerir pagamentos. Dinheiro exato em unidades inteiras.", p2t: "Funciona offline", p2: "Viagens, gastos e câmbio ficam no aparelho. Registrar e acertar não exige conexão.", p3t: "Acertos verificáveis", p3: "Cada comprovante tem código de integridade, validade de 7 dias e pede a confirmação do recebedor antes da cópia.", privacy: "Sem cadastro, sem servidor, sem rastreamento. Levar uma viagem para outro aparelho é um arquivo JSON, com prévia e confirmação antes de importar. O Pario não movimenta dinheiro.", ctaTitle: "Na próxima viagem, sem planilha.", source: "código" },
    es: { title: "Pario — divide el viaje con las menos transferencias", navHow: "Cómo funciona", navFeatures: "Funciones", navPrivacy: "Sin conexión y privacidad", openApp: "Abrir app", openPario: "Abrir Pario", eyebrow: "SIN CONEXIÓN · SIN CUENTA", h1: "Divide el viaje. Salda con las menos transferencias.", lead: "Anota quién pagó y quién participó. Pario compensa las deudas y sugiere el menor conjunto de pagos que lo deja todo a cero.", demoTitle: "FIN DE SEMANA EN LISBOA · 4 VIAJEROS", demoHint: "Activa o quita gastos y observa cómo cambian las transferencias.", debts: "deudas directas", moves: "transferencias", settled: "Todo saldado", dinner: "Cena", taxi: "Taxi", museum: "Museo", groceries: "Súper", coffee: "Café", boat: "Barco", s1: "Crea el viaje y agrega a los viajeros.", s2: "Anota cada gasto en dos pasos: detalles y división.", s3: "Salda: revisa las transferencias sugeridas y marca cada una como pagada.", p1t: "Mínimo de transferencias", p1: "Los saldos se compensan antes de sugerir pagos. Dinero exacto en unidades enteras.", p2t: "Funciona sin conexión", p2: "Viajes, gastos y cambio se quedan en el dispositivo. Anotar y saldar no requiere red.", p3t: "Saldos verificables", p3: "Cada comprobante lleva código de integridad, validez de 7 días y pide confirmar al receptor antes de copiar.", privacy: "Sin registro, sin servidor, sin rastreo. Llevar un viaje a otro dispositivo es un archivo JSON, con vista previa y confirmación antes de importar. Pario no mueve dinero.", ctaTitle: "El próximo viaje, sin hoja de cálculo.", source: "código" },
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

  function renderDemo() {
    const net = PEOPLE.map(() => 0);
    let total = 0;
    let debts = 0;
    for (const e of EXPENSES.filter((x) => active.has(x.key))) {
      e.shares.forEach((share, person) => {
        total += share;
        net[person] -= share;
        net[e.payer] += share;
        if (person !== e.payer) debts++;
      });
    }
    const transfers = settle(net);
    $("total").textContent = euro(total);
    $("debts").textContent = debts;
    $("moves").textContent = transfers.length;
    $("transfers").replaceChildren(
      ...(transfers.length ? transfers : [null]).map((tr) => {
        const li = document.createElement("li");
        if (!tr) {
          li.className = "settled";
          li.textContent = T[lang].settled;
          return li;
        }
        const names = document.createElement("span");
        names.textContent = `${PEOPLE[tr.from]} → ${PEOPLE[tr.to]}`;
        const amount = document.createElement("span");
        amount.textContent = euro(tr.amount);
        li.append(names, amount);
        return li;
      }),
    );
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

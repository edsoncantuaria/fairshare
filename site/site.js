// Marks the demo route as settled, switches language and reveals sections on scroll.
(() => {
  const T = {
    en: { tag: "OFFLINE · NO ACCOUNT", h1: "Split the trip. Settle with the fewest transfers.", lead: "The trip is a route and every expense is a stop on it. Add who paid and who joined; Fairshare finds the smallest set of payments that evens everything out.", trip: "LISBON WEEKEND · 4 PEOPLE", settle: "Settle up", badge: "✓ ALL SETTLED", note: "Six expenses, four people, three transfers. Numbers from the demo group.", f1t: "Exact money", f1: "Integer minor units, JPY and KWD included. No floating-point drift.", f2t: "Four ways to split", f2: "Equal, by parts, exact amounts or percentages that must add up.", f3t: "Yours alone", f3: "Everything stays on the device. Export and import JSON, validated." },
    pt: { tag: "OFFLINE · SEM CONTA", h1: "Divida a viagem. Acerte com o mínimo de transferências.", lead: "A viagem é uma rota e cada gasto é uma parada nela. Registre quem pagou e quem participou; o Fairshare acha o menor conjunto de pagamentos que zera tudo.", trip: "FIM DE SEMANA EM LISBOA · 4 PESSOAS", settle: "Acertar", badge: "✓ TUDO QUITE", note: "Seis gastos, quatro pessoas, três transferências. Números do grupo de demonstração.", f1t: "Dinheiro exato", f1: "Unidades menores inteiras, inclusive JPY e KWD. Sem erro de ponto flutuante.", f2t: "Quatro jeitos de dividir", f2: "Igual, por partes, valores exatos ou percentuais que precisam fechar.", f3t: "Só seu", f3: "Tudo fica no aparelho. Exporte e importe JSON, validado." },
    es: { tag: "SIN CONEXIÓN · SIN CUENTA", h1: "Divide el viaje. Salda con las menos transferencias.", lead: "El viaje es una ruta y cada gasto es una parada en ella. Anota quién pagó y quién participó; Fairshare encuentra el menor conjunto de pagos que lo deja todo a cero.", trip: "FIN DE SEMANA EN LISBOA · 4 PERSONAS", settle: "Saldar", badge: "✓ TODO SALDADO", note: "Seis gastos, cuatro personas, tres transferencias. Cifras del grupo de demostración.", f1t: "Dinero exacto", f1: "Unidades menores enteras, incluidos JPY y KWD. Sin errores de coma flotante.", f2t: "Cuatro formas de dividir", f2: "Por igual, por partes, importes exactos o porcentajes que deben sumar.", f3t: "Solo tuyo", f3: "Todo queda en el dispositivo. Exporta e importa JSON, validado." },
  };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stage = document.getElementById("stage");
  const btn = document.getElementById("settle");
  let lang = (navigator.language || "en").slice(0, 2);
  if (!T[lang]) lang = "en";

  function render() {
    document.documentElement.lang = lang === "pt" ? "pt-BR" : lang;
    document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = T[lang][el.dataset.i18n]; });
    document.querySelectorAll(".langs button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
  }

  function setSettled(settled) { stage.dataset.route = settled ? "settled" : "open"; btn.setAttribute("aria-pressed", String(settled)); }

  btn.addEventListener("click", () => setSettled(stage.dataset.route !== "settled"));
  document.querySelectorAll(".langs button").forEach((b) => b.addEventListener("click", () => { lang = b.dataset.lang; render(); }));
  render();

  if (reduced) setSettled(true);
  else setTimeout(() => setSettled(true), 900);

  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("on"); io.unobserve(e.target); } }), { threshold: 0.15 });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
})();

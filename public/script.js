/* Comportamento do modal "Nova ideia" e validação do formulário no navegador */
(function () {
  const modal = document.getElementById("modal");
  const form = document.querySelector("[data-idea-form]");
  let lastTrigger = null;

  const RULES = {
    title: [3, 80],
    category: [2, 40],
    description: [10, 500],
  };

  /* Abre o modal, trava a rolagem e leva o foco ao primeiro campo */
  function openModal(trigger) {
    lastTrigger = trigger || null;
    modal.hidden = false;
    modal.classList.remove("hide");
    modal.classList.add("addScroll");
    document.body.classList.add("hideScroll");
    const first = modal.querySelector("[aria-invalid='true']") || modal.querySelector("input, textarea");
    if (first) first.focus();
  }

  /* Fecha o modal e devolve o foco a quem o abriu */
  function closeModal() {
    modal.classList.add("hide");
    modal.classList.remove("addScroll");
    modal.hidden = true;
    document.body.classList.remove("hideScroll");
    /* Aberto pelo servidor (envio com erro), não há quem o abriu: o foco vai para o botão da página */
    const target = lastTrigger || document.querySelector("[data-open-modal]");
    if (target) target.focus();
  }

  /* Valida uma URL http(s) absoluta */
  function isHttpUrl(value) {
    try {
      const url = new URL(value);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch (e) {
      return false;
    }
  }

  /* Mostra ou limpa a mensagem de erro de um campo */
  function setError(field, message) {
    const hint = document.getElementById("erro-" + field.name);
    hint.textContent = message || "";
    if (message) field.setAttribute("aria-invalid", "true");
    else field.removeAttribute("aria-invalid");
  }

  /* Confere todos os campos antes do envio; foca o primeiro com erro */
  function validate(event) {
    let firstInvalid = null;
    Array.from(form.elements).forEach(function (field) {
      if (!field.name) return;
      const value = field.value.trim();
      let message = "";
      if (RULES[field.name]) {
        const min = RULES[field.name][0];
        const max = RULES[field.name][1];
        if (value.length < min || value.length > max) message = "Use de " + min + " a " + max + " caracteres.";
      } else if (!isHttpUrl(value)) {
        message = "Informe um endereço começando com http:// ou https://.";
      }
      setError(field, message);
      if (message && !firstInvalid) firstInvalid = field;
    });
    if (firstInvalid) {
      event.preventDefault();
      firstInvalid.focus();
    }
  }

  document.querySelectorAll("[data-open-modal]").forEach(function (button) {
    button.addEventListener("click", function () { openModal(button); });
  });
  document.querySelectorAll("[data-close-modal]").forEach(function (button) {
    button.addEventListener("click", closeModal);
  });
  /* Mantém o Tab dentro do modal aberto (padrão de diálogo modal do WAI-ARIA APG) */
  function trapTab(event) {
    const focusable = Array.from(modal.querySelectorAll("input, textarea, button, a[href]")).filter(function (el) {
      return !el.disabled && el.offsetParent !== null;
    });
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || !modal.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !modal.contains(document.activeElement))) {
      event.preventDefault();
      first.focus();
    }
  }

  document.addEventListener("keydown", function (event) {
    if (modal.hidden) return;
    if (event.key === "Escape") closeModal();
    else if (event.key === "Tab") trapTab(event);
  });
  document.querySelectorAll(".idea img").forEach(function (img) {
    img.addEventListener("error", function () { img.src = "/img/logo.png"; }, { once: true });
  });
  /* Salvando: o botão avisa e um segundo toque não envia de novo. aria-disabled, e não disabled, para o foco ficar nele (#81) */
  let salvando = false;
  let prazos = [];
  function setSaving(on) {
    salvando = on;
    const button = form.querySelector("[type=submit]");
    button.textContent = on ? "Salvando…" : "Salvar";
    if (on) button.setAttribute("aria-disabled", "true");
    else button.removeAttribute("aria-disabled");
    showWait(on ? "Salvando a ideia…" : "", false);
    prazos.forEach(clearTimeout);
    prazos = [];
  }

  /* Diz que ainda está salvando: no começo, só para o leitor de tela; se demorar, à vista, junto do botão (#88) */
  function showWait(text, visible) {
    const status = modal.querySelector("[data-form-status]");
    status.className = visible ? "form-alert form-failure form-wait" : "sr-only";
    status.textContent = text;
    if (visible) form.querySelector("[type=submit]").scrollIntoView({ block: "nearest" });
  }

  /* Mostra por que não salvou, com o que a pessoa digitou ainda no formulário */
  function showFailure(html) {
    const page = new DOMParser().parseFromString(html, "text/html");
    const reason = page.querySelector(".form-alert");
    let firstInvalid = null;
    Array.from(form.elements).forEach(function (field) {
      const hint = field.name && page.getElementById("erro-" + field.name);
      if (!hint || !hint.textContent.trim()) return;
      setError(field, hint.textContent.trim());
      if (!firstInvalid) firstInvalid = field;
    });
    setSaving(false);
    if (modal.hidden) openModal(lastTrigger);
    /* Junto do botão, onde a pessoa está olhando */
    modal.querySelector("[data-form-failure]").textContent =
      (reason && reason.textContent.trim()) || "Não foi possível salvar agora. O que você digitou continua aqui. Tente de novo.";
    if (firstInvalid) return firstInvalid.focus();
    /* O aviso empurra o botão para baixo: trazer o botão deixa os dois na tela */
    const button = form.querySelector("[type=submit]");
    button.focus();
    button.scrollIntoView({ block: "nearest" });
  }

  /* Um servidor gratuito parado leva até 1 minuto para acordar: antes disso, só o aviso de espera.
     Sem resposta até o fim do segundo prazo, vale como falha, e a pessoa pode tentar de novo (#88) */
  const WAIT_NOTICE_MS = 8000;
  const SAVE_TIMEOUT_MS = 90000;

  /* Envia sem sair da página: se falhar, o texto não se perde. Sem JavaScript, o formulário é enviado do jeito comum */
  function save(event) {
    if (salvando) return event.preventDefault();
    if (event.defaultPrevented) return;
    event.preventDefault();
    modal.querySelector("[data-form-failure]").textContent = "";
    setSaving(true);
    const limit = new AbortController();
    prazos = [
      setTimeout(showWait, WAIT_NOTICE_MS, "Ainda salvando. Na primeira visita, o servidor pode levar até 1 minuto para acordar. Não precisa tocar de novo.", true),
      setTimeout(function () { limit.abort(); }, SAVE_TIMEOUT_MS),
    ];
    /* O redirecionamento é o sinal de que salvou. Seguido pelo fetch, a CSP (upgrade-insecure-requests) o levaria a https, que não existe no servidor local */
    fetch(form.action, { method: "POST", body: new URLSearchParams(new FormData(form)), redirect: "manual", signal: limit.signal })
      .then(function (res) {
        if (res.type === "opaqueredirect") return window.location.assign("/ideias?criada=1");
        return res.text().then(showFailure);
      })
      .catch(function () { showFailure(""); });
  }

  if (form) {
    form.addEventListener("submit", validate);
    form.addEventListener("submit", save);
    /* Ao voltar pelo navegador, a página pode vir da memória ainda em "Salvando…" */
    window.addEventListener("pageshow", function (event) { if (event.persisted) setSaving(false); });
    /* A mensagem sai assim que a pessoa mexe no campo; o envio confere de novo */
    form.addEventListener("input", function (event) {
      if (event.target.getAttribute("aria-invalid") === "true") setError(event.target, "");
    });
  }
  if (!modal.hidden) openModal(null);

  /* O aviso "Ideia cadastrada" já está na tela: o endereço sem "criada" não o repete ao recarregar (#84) */
  const address = new URL(window.location.href);
  if (address.searchParams.has("criada")) {
    address.searchParams.delete("criada");
    window.history.replaceState(null, "", address);
  }
})();
/* Fim de script.js */

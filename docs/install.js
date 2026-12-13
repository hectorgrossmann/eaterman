(() => {
  const installBtns = document.querySelectorAll("[data-install]");
  const hints = document.querySelectorAll("[data-install-hint]");
  let deferredPrompt = null;

  function isIos() {
    return /iphone|ipad|ipod/i.test(navigator.userAgent);
  }

  function isAndroid() {
    return /android/i.test(navigator.userAgent);
  }

  function isStandalone() {
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true
    );
  }

  function isSecureContextOk() {
    return window.isSecureContext || location.hostname === "localhost" || location.hostname === "127.0.0.1";
  }

  function isCdnHost() {
    const h = location.hostname;
    return h.includes("jsdelivr") || h.includes("githack") || h.includes("githubusercontent");
  }

  function setHint(text) {
    hints.forEach((el) => {
      el.hidden = !text;
      el.textContent = text || "";
    });
  }

  function defaultHint() {
    if (isStandalone()) {
      return "Eaterman est déjà installé sur cet appareil.";
    }
    if (!isSecureContextOk()) {
      return "L'installation nécessite HTTPS. Ouvre le lien public (pas un fichier local).";
    }
    if (isCdnHost()) {
      return "Pour installer l'app, ouvre https://hectorgrossmann.github.io/eaterman/installer.html (pas le lien CDN).";
    }
    if (isIos()) {
      return "iPhone / iPad : touche Partager puis « Sur l'écran d'accueil ».";
    }
    if (isAndroid()) {
      return "Android : touche « Installer l'app », ou menu ⋮ → « Installer l'application ».";
    }
    return "PC : clique « Installer l'app ». Sinon Chrome/Edge → icône ⊕ Installer dans la barre d'adresse.";
  }

  function refreshButtons() {
    const installed = isStandalone();
    installBtns.forEach((btn) => {
      btn.hidden = false;
      btn.disabled = installed;
      btn.textContent = installed ? "Déjà installé" : "Installer l'app";
    });
    setHint(defaultHint());
  }

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    refreshButtons();
    setHint("Prêt : clique « Installer l'app » pour l'ajouter à cet appareil.");
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    refreshButtons();
    setHint("App installée. Lance-la depuis l'écran d'accueil ou le menu Démarrer.");
  });

  async function promptInstall(event) {
    event.preventDefault();
    if (isStandalone()) {
      setHint("Eaterman est déjà installé sur cet appareil.");
      return;
    }
    if (isCdnHost()) {
      setHint("CDN : installation bloquée. Ouvre https://hectorgrossmann.github.io/eaterman/installer.html");
      location.href = "https://hectorgrossmann.github.io/eaterman/installer.html";
      return;
    }
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      deferredPrompt = null;
      if (choice && choice.outcome === "accepted") {
        setHint("Installation acceptée…");
      } else {
        setHint(defaultHint());
      }
      return;
    }
    if (isIos()) {
      setHint("iPhone : Safari → Partager → Sur l'écran d'accueil.");
      return;
    }
    setHint(
      "Chrome n'a pas encore proposé l'installation. Vérifie : HTTPS, icône ⊕ dans la barre d'adresse, ou menu ⋮ → Installer Eaterman."
    );
  }

  installBtns.forEach((btn) => btn.addEventListener("click", promptInstall));
  refreshButtons();

  if ("serviceWorker" in navigator && isSecureContextOk() && !isCdnHost()) {
    navigator.serviceWorker.register("./sw.js").catch((err) => {
      console.warn("SW", err);
      setHint("Service worker indisponible : " + (err && err.message ? err.message : "erreur") + ". Réessaie sur github.io.");
    });
  } else if (isCdnHost()) {
    setHint(defaultHint());
  }
})();

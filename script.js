(() => {
  const appScriptAlreadyPresent = document.querySelector('script[src$="app.js"]');

  if (window.__dailyFocusAppLoaded || appScriptAlreadyPresent) {
    return;
  }

  const script = document.createElement("script");
  script.src = "app.js";
  script.defer = true;
  document.head.append(script);
})();

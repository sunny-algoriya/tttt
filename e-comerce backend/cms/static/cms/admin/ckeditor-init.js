(function () {
  function initEditors() {
    if (typeof window.CKEDITOR === "undefined") {
      return;
    }
    document.querySelectorAll("textarea.cms-html-editor").forEach(function (el) {
      if (!el.id || window.CKEDITOR.instances[el.id]) {
        return;
      }
      window.CKEDITOR.replace(el.id, {
        height: 360,
        removePlugins: "elementspath",
        resize_enabled: true,
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initEditors);
  } else {
    initEditors();
  }
})();

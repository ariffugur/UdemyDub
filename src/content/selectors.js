// Udemy sayfasına özgü her şey burada durur.
(() => {
  const UD = (globalThis.UD ??= {});

  UD.selectors = { video: 'video' };

  /** Ders kimliği; ders sayfası değilse null. */
  UD.lectureId = () => location.pathname.match(/\/learn\/.*?lecture\/(\d+)/)?.[1] ?? null;

  /** Kurs adı; adreste kısa ad olarak yazar. */
  UD.courseTitle = () => location.pathname.match(/\/course\/([^/]+)/)?.[1] ?? '';
})();

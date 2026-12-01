(() => {
  const viewer = document.querySelector('.image-viewer');
  if (!viewer || typeof viewer.showModal !== 'function') return;

  const stage = viewer.querySelector('.image-viewer-stage');
  const image = stage.querySelector('img');
  const links = Array.from(document.querySelectorAll('main a[href]')).filter(link =>
    link.querySelector('img') && /\.(?:jpe?g|png|webp|svg|avif|gif)$/i.test(link.pathname)
  );
  let opener;
  let returning = false;
  let returnY = 0;

  function openImage(link, scrollPosition) {
    opener = link;
    returnY = scrollPosition;
    image.alt = link.querySelector('img').alt;
    image.src = link.href;
    viewer.showModal();
  }

  for (const [index, link] of links.entries()) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
          event.shiftKey || event.altKey || link.hasAttribute('download')) return;
      event.preventDefault();
      const entry = { index, scrollY: window.scrollY };
      history.pushState({ ...history.state, imageViewer: entry }, '');
      openImage(link, entry.scrollY);
    });
  }

  function syncWithHistory() {
    returning = false;
    const entry = history.state?.imageViewer;
    const link = links[entry?.index];
    if (link) openImage(link, entry.scrollY);
    else if (viewer.open) {
      viewer.close();
      requestAnimationFrame(() => {
        if (!viewer.open) window.scrollTo(0, returnY);
      });
    }
  }

  function returnToPage() {
    if (!returning) {
      returning = true;
      history.back();
    }
  }

  viewer.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    returnToPage();
  });
  // A tap during momentum scrolling can end without generating a click.
  const back = viewer.querySelector('button');
  back.addEventListener('touchend', event => {
    if (event.touches.length || event.changedTouches.length !== 1) return;
    const touch = event.changedTouches[0];
    if (document.elementFromPoint(touch.clientX, touch.clientY) !== back) return;
    event.preventDefault();
    returnToPage();
  }, { passive: false });
  viewer.addEventListener('cancel', event => {
    event.preventDefault();
    returnToPage();
  });
  window.addEventListener('popstate', syncWithHistory);

  function updateZoom() {
    if (!viewer.open) return;
    const canZoom = image.naturalWidth > stage.clientWidth || image.naturalHeight > stage.clientHeight;
    if (canZoom) {
      image.setAttribute('role', 'button');
      image.setAttribute('aria-pressed', image.getAttribute('aria-pressed') || 'false');
      image.tabIndex = 0;
    } else {
      image.removeAttribute('role');
      image.removeAttribute('aria-pressed');
      image.removeAttribute('tabindex');
    }
  }

  function toggleZoom() {
    if (image.hasAttribute('aria-pressed')) {
      image.setAttribute('aria-pressed', String(image.getAttribute('aria-pressed') !== 'true'));
    }
  }

  image.addEventListener('load', updateZoom);
  window.addEventListener('resize', updateZoom);
  image.addEventListener('click', toggleZoom);
  image.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      toggleZoom();
    }
  });
  stage.addEventListener('click', event => {
    if (event.target === stage) returnToPage();
  });
  viewer.addEventListener('close', () => {
    if (viewer.open) return;
    image.removeAttribute('src');
    image.removeAttribute('aria-pressed');
    image.removeAttribute('role');
    image.removeAttribute('tabindex');
    stage.scrollTo(0, 0);
    opener?.focus({ preventScroll: true });
  });
  syncWithHistory();
})();

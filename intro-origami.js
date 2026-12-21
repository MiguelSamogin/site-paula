(() => {
  function startLogoIntro({ onComplete }) {
    const $ = (id) => document.getElementById(id);
    const gsap = window.gsap;
    const intro = $("intro");
    const logo = $("introLogo");
    const svg = $("logoSvg");
    const mountain = svg.querySelectorAll(".eagle");
    const name = $("introName");
    const skipButton = $("skipIntro");
    const nameBounds = name.getBBox();
    const viewBox = svg.viewBox.baseVal;
    const nameCenterX = nameBounds.x + nameBounds.width / 2;
    const nameCenterY = nameBounds.y + nameBounds.height / 2;
    const centerX = viewBox.x + viewBox.width / 2;
    const centerY = viewBox.y + viewBox.height / 2;
    const shine = createNameShine(svg, name, nameBounds);
    gsap.set(name, { svgOrigin: `${nameCenterX} ${nameCenterY}` });
    gsap.set(skipButton, { autoAlpha: 0 });

    const timeline = gsap.timeline({ onComplete });
    timeline
      .set(logo, { visibility: "visible" })
      .from(logo, { y: -window.innerHeight, duration: 0.72, ease: "expo.out" })
      .to(skipButton, { autoAlpha: 1, duration: 0.3 }, "<0.35")
      .addLabel("mountainSweep", "+=0.08")
      .to(mountain, { y: 640, autoAlpha: 0, duration: 0.78, ease: "power2.in" }, "mountainSweep")
      .to(name, {
        x: centerX - nameCenterX,
        y: centerY - nameCenterY,
        scale: 1.14,
        duration: 0.68,
        ease: "power3.inOut",
      }, "mountainSweep+=0.08")
      .set(shine.overlay, { opacity: 1 }, "mountainSweep+=0.78")
      .to(shine.position, {
        x: shine.endX,
        duration: 0.95,
        ease: "sine.inOut",
        onUpdate: shine.updateGradient,
      })
      .to(shine.overlay, { opacity: 0, duration: 0.12, ease: "power1.out" }, "<0.82")
      .addLabel("reveal", "+=0.08")
      .to(intro, { yPercent: 100, duration: 0.62, ease: "power2.in" }, "reveal")
      .to(skipButton, { autoAlpha: 0, duration: 0.2 }, "reveal");

    skipButton.addEventListener("click", () => timeline.progress(1), { once: true });
  }

  function createNameShine(svg, name, bounds) {
    const namespace = svg.namespaceURI;
    let defs = svg.querySelector("defs");
    if (!defs) {
      defs = document.createElementNS(namespace, "defs");
      svg.insertBefore(defs, svg.firstChild);
    }

    const gradient = document.createElementNS(namespace, "linearGradient");
    gradient.id = "introNameShineGradient";
    gradient.setAttribute("gradientUnits", "userSpaceOnUse");
    const gradientWidth = bounds.width * 1.6;
    const gradientHeight = gradientWidth * Math.tan((18 * Math.PI) / 180);
    const gradientCenterY = bounds.y + bounds.height / 2;
    gradient.setAttribute("y1", gradientCenterY - gradientHeight / 2);
    gradient.setAttribute("y2", gradientCenterY + gradientHeight / 2);

    [
      ["0%", 0],
      ["40%", 0],
      ["45%", 0.12],
      ["48%", 0.55],
      ["50%", 1],
      ["52%", 0.55],
      ["55%", 0.12],
      ["60%", 0],
      ["100%", 0],
    ].forEach(([offset, opacity]) => {
      const stop = document.createElementNS(namespace, "stop");
      stop.setAttribute("offset", offset);
      stop.setAttribute("stop-color", "#aff5eb");
      stop.setAttribute("stop-opacity", opacity);
      gradient.appendChild(stop);
    });
    defs.appendChild(gradient);

    const position = { x: bounds.x - gradientWidth / 2 };
    const endX = bounds.x + bounds.width - gradientWidth / 2;
    const updateGradient = () => {
      gradient.setAttribute("x1", position.x);
      gradient.setAttribute("x2", position.x + gradientWidth);
    };
    updateGradient();

    const overlay = document.createElementNS(namespace, "g");
    overlay.setAttribute("opacity", "0");
    overlay.style.filter = "drop-shadow(0 0 7px rgba(175, 245, 235, 0.75))";
    name.querySelectorAll(".letter").forEach((letter) => {
      const highlight = letter.cloneNode();
      highlight.removeAttribute("class");
      highlight.setAttribute("fill", `url(#${gradient.id})`);
      highlight.setAttribute("stroke", "none");
      overlay.appendChild(highlight);
    });
    name.appendChild(overlay);

    return { overlay, position, endX, updateGradient };
  }

  window.startLogoIntro = startLogoIntro;
})();

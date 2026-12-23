// Abertura do site: pontos dispersos se conectam, desenham as águias da marca
// e, ao final, a tela se abre enquanto o símbolo voa até o cabeçalho.
(() => {
  const SIGNAL = "#8fe6df";
  const CREAM = "#fdfdf8";
  // Ritmo da abertura: 1 é o original; valores menores deixam mais lento.
  const SPEED = .8;

  function startLogoIntro({ onReveal, onComplete }) {
    const $ = (id) => document.getElementById(id);
    const gsap = window.gsap;
    const intro = $("intro");
    const svg = $("logoSvg");
    const birds = Array.from(svg.querySelectorAll(".eagle"));
    const pieces = Array.from(svg.querySelectorAll(".piece"));
    const name = $("introName");
    const letters = Array.from(name.querySelectorAll(".letter"));
    const brand = $("introBrand");
    const tagline = brand.querySelector(".intro__tagline");
    const skipButton = $("skipIntro");
    const headerSymbol = document.querySelector(".header .brand-symbol-crop");

    const phrases = fillTagline(tagline);
    const shutters = createShutters(intro);
    const network = createNetwork(svg, birds);
    const shine = createShine(svg, pieces, letters);
    maskName(svg, name);

    pieces.forEach((piece) => {
      const length = piece.getTotalLength();
      gsap.set(piece, { strokeDasharray: length, strokeDashoffset: length });
    });
    gsap.set(pieces, { fillOpacity: 0, stroke: SIGNAL, strokeWidth: 3 });
    gsap.set(letters, { y: 190 });
    gsap.set(phrases, { y: 14, autoAlpha: 0 });
    gsap.set(tagline, { "--rule": 0 });
    gsap.set(brand, { autoAlpha: 1 });
    gsap.set($("introLogo"), { visibility: "visible" });
    intro.style.background = "none";

    // Distância entre as águias da abertura e o símbolo do cabeçalho.
    const flight = () => {
      const boxes = birds.map((bird) => bird.getBoundingClientRect());
      const left = Math.min(...boxes.map((box) => box.left));
      const right = Math.max(...boxes.map((box) => box.right));
      const top = Math.min(...boxes.map((box) => box.top));
      const bottom = Math.max(...boxes.map((box) => box.bottom));
      const base = svg.getBoundingClientRect();
      const target = headerSymbol.getBoundingClientRect();
      return {
        origin: `${(left + right) / 2 - base.left}px ${(top + bottom) / 2 - base.top}px`,
        x: target.left + target.width / 2 - (left + right) / 2,
        y: target.top + target.height / 2 - (top + bottom) / 2,
        scale: Math.min(target.width / (right - left), target.height / (bottom - top))
      };
    };

    const timeline = gsap.timeline({ onComplete });
    timeline
      .to(skipButton, { autoAlpha: 1, duration: .4 }, .3)

      // 1. Os pontos surgem espalhados e se aproximam.
      .to(network.group, { autoAlpha: 1, duration: .4 }, 0)
      .to(network.points, {
        x: (index, point) => point.endX,
        y: (index, point) => point.endY,
        duration: 1.25,
        ease: "expo.inOut",
        stagger: { amount: .22, from: "random" },
        onUpdate: network.render
      }, .05)

      // 2. As conexões viram o contorno e o contorno ganha corpo.
      .to(pieces, { strokeDashoffset: 0, duration: .95, ease: "power2.inOut", stagger: .035 }, 1)
      .to(network.group, { autoAlpha: 0, duration: .5 }, 1.45)
      .to(pieces, { fillOpacity: 1, stroke: CREAM, strokeWidth: 1.6, duration: .55, ease: "power2.out", stagger: .035 }, 1.7)

      // 3. O nome sobe por trás da linha de base e a frase se apresenta.
      .to(letters, { y: 0, duration: .8, ease: "expo.out", stagger: .028 }, 1.8)
      .to(tagline, { "--rule": 1, duration: .8, ease: "expo.inOut" }, 2.15)
      .to(phrases, { y: 0, autoAlpha: 1, duration: .6, ease: "power3.out", stagger: .22 }, 2.5)
      .fromTo(shine, { attr: { x: -500 } }, { attr: { x: 1900 }, duration: 1.1, ease: "power2.inOut" }, 2.55)

      // 4. A tela se abre ao meio e o símbolo assume seu lugar no cabeçalho.
      .addLabel("open", 3.95)
      .to([name, brand, skipButton], { autoAlpha: 0, duration: .3, ease: "power2.in" }, "open")
      .to(shutters.edges, { scaleX: 1, duration: .4, ease: "expo.inOut" }, "open")
      .call(onReveal, null, "open+=.32")
      .to(shutters.top, { yPercent: -101, duration: .95, ease: "expo.inOut" }, "open+=.32")
      .to(shutters.bottom, { yPercent: 101, duration: .95, ease: "expo.inOut" }, "open+=.32");

    if (headerSymbol) {
      let path;
      timeline
        .to(svg, {
          x: () => {
            path = flight();
            svg.style.transformOrigin = path.origin;
            return path.x;
          },
          y: () => path.y,
          scale: () => path.scale,
          duration: .95,
          ease: "expo.inOut"
        }, "open+=.32")
        .to(svg, { autoAlpha: 0, duration: .25 }, "open+=1.2");
    } else {
      timeline.to(svg, { autoAlpha: 0, duration: .3 }, "open");
    }

    timeline.timeScale(SPEED);

    // Pular leva direto à abertura da tela, sem corte seco.
    const skip = () => {
      document.removeEventListener("keydown", skipWithEscape);
      if (timeline.time() < timeline.labels.open) timeline.seek("open");
    };
    const skipWithEscape = (event) => {
      if (event.key === "Escape") skip();
    };
    skipButton.addEventListener("click", skip, { once: true });
    document.addEventListener("keydown", skipWithEscape);
  }

  function svgElement(tag, attributes = {}) {
    const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
    return element;
  }

  // Separa a frase do HTML em suas duas sentenças, sem alterar o texto.
  function fillTagline(tagline) {
    const target = tagline.querySelector(".intro__tagline-text");
    const sentences = tagline.getAttribute("aria-label").match(/[^.]+\.?/g) || [];
    target.textContent = "";
    return sentences.map((sentence) => {
      const span = document.createElement("span");
      span.textContent = sentence.trim();
      target.append(span, " ");
      return span;
    });
  }

  function createShutters(intro) {
    const [top, bottom] = ["top", "bottom"].map((side) => {
      const shutter = document.createElement("div");
      shutter.className = `intro__shutter intro__shutter--${side}`;
      shutter.setAttribute("aria-hidden", "true");
      shutter.appendChild(document.createElement("i"));
      intro.prepend(shutter);
      return shutter;
    });
    return { top, bottom, edges: [top.firstChild, bottom.firstChild] };
  }

  // Pontos que partem de posições dispersas e terminam sobre o contorno das águias.
  function createNetwork(svg, birds) {
    const group = svgElement("g", { opacity: 0, "aria-hidden": "true" });
    const points = [];
    const links = [];

    birds.forEach((bird) => {
      const flock = [];
      bird.querySelectorAll(".piece").forEach((piece) => {
        const length = piece.getTotalLength();
        for (let step = 0; step < 4; step += 1) {
          const end = piece.getPointAtLength(length * step / 4);
          const angle = Math.random() * Math.PI * 2;
          const reach = .55 + Math.random() * .6;
          flock.push({
            x: 1000 + Math.cos(angle) * 1050 * reach,
            y: 940 + Math.sin(angle) * 620 * reach,
            endX: end.x,
            endY: end.y,
            dot: svgElement("circle", { r: Math.random() < .2 ? 8 : 4.5, fill: SIGNAL })
          });
        }
      });
      flock.forEach((point, index) => {
        [1, 5].forEach((offset) => {
          const other = flock[index + offset];
          if (other) links.push({ a: point, b: other, line: svgElement("line", { stroke: SIGNAL, "stroke-width": 1.5 }) });
        });
      });
      points.push(...flock);
    });

    const render = () => {
      points.forEach(({ x, y, dot }) => {
        dot.setAttribute("cx", x);
        dot.setAttribute("cy", y);
      });
      links.forEach(({ a, b, line }) => {
        const distance = Math.hypot(a.x - b.x, a.y - b.y);
        line.setAttribute("x1", a.x);
        line.setAttribute("y1", a.y);
        line.setAttribute("x2", b.x);
        line.setAttribute("y2", b.y);
        line.setAttribute("stroke-opacity", Math.max(.05, .6 - distance / 1100));
      });
    };

    group.append(...links.map(({ line }) => line), ...points.map(({ dot }) => dot));
    svg.appendChild(group);
    render();
    return { group, points, render };
  }

  // Janela fixa atrás da qual as letras sobem.
  function maskName(svg, name) {
    const bounds = name.getBBox();
    const clip = svgElement("clipPath", { id: "introNameClip" });
    clip.appendChild(svgElement("rect", {
      x: bounds.x - 20,
      y: bounds.y - 12,
      width: bounds.width + 40,
      height: bounds.height + 20
    }));
    svg.appendChild(clip);
    name.setAttribute("clip-path", "url(#introNameClip)");
  }

  // Faixa de luz recortada pelo próprio desenho da marca.
  function createShine(svg, pieces, letters) {
    const gradient = svgElement("linearGradient", { id: "introShine", gradientTransform: "rotate(14)" });
    [[0, 0], [.5, .95], [1, 0]].forEach(([offset, opacity]) => {
      gradient.appendChild(svgElement("stop", { offset, "stop-color": "#4fc9c0", "stop-opacity": opacity }));
    });
    const clip = svgElement("clipPath", { id: "introLogoClip" });
    [...pieces, ...letters].forEach((shape) => {
      clip.appendChild(svgElement("path", { d: shape.getAttribute("d") }));
    });
    const group = svgElement("g", { "clip-path": "url(#introLogoClip)", "aria-hidden": "true" });
    const band = svgElement("rect", { x: -500, y: 560, width: 420, height: 840, fill: "url(#introShine)" });
    group.appendChild(band);
    svg.append(gradient, clip, group);
    return band;
  }

  window.startLogoIntro = startLogoIntro;
})();

// Aguarda o HTML estar pronto antes de localizar elementos e registrar interações.
document.addEventListener("DOMContentLoaded", () => {
  // Detecta suporte a animações, preferência por movimento reduzido e ponteiro preciso.
  const gsap = window.gsap;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canAnimate = Boolean(gsap && !reducedMotion);
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // Atualiza automaticamente o ano exibido no rodapé.
  const year = document.querySelector("#year");
  if (year) year.textContent = new Date().getFullYear();

  // Registra o plugin que sincroniza animações com a rolagem da página.
  if (gsap && window.ScrollTrigger) {
    gsap.registerPlugin(window.ScrollTrigger);
  }
  // Mantém a página oculta até a abertura terminar.
  const intro = document.querySelector(".page-intro");
  const hasAnimatedIntro = Boolean(intro && canAnimate && window.startLogoIntro);
  let introFinished = !hasAnimatedIntro;
  const startAutoplayAfterIntro = [];
  let pageAnimationsStarted = false;

  function startPageAnimationsOnce() {
    if (pageAnimationsStarted) return;
    pageAnimationsStarted = true;
    startPageAnimations();
  }

  if (intro && hasAnimatedIntro) {
    gsap.set(".header .brand, .header .menu-toggle, .header .nav > *, .hero-copy > *, .hero-photo, .hero-stamp, .hero-orbit, .hero-caption, .hero-bottom-label", {
      autoAlpha: 0
    });

    // Libera o site assim que a tela começa a se abrir.
    const revealPage = () => {
      if (introFinished) return;
      document.body.classList.remove("is-intro");
      document.documentElement.classList.remove("intro-pending");
      introFinished = true;
      startPageAnimationsOnce();
      startAutoplayAfterIntro.forEach((startAutoplay) => startAutoplay());
    };
    const finishIntro = () => {
      revealPage();
      intro.remove();
    };

    try {
      window.startLogoIntro({ onReveal: revealPage, onComplete: finishIntro });
    } catch (error) {
      // Uma falha na abertura nunca pode deixar o site bloqueado.
      console.error(error);
      window.setTimeout(finishIntro, 0);
    }
  } else {
    if (intro) intro.remove();
    document.body.classList.remove("is-intro");
    document.documentElement.classList.remove("intro-pending");
  }
  // Reúne os elementos usados para controlar o menu responsivo.
  const menuButton = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".nav");
  const header = document.querySelector(".header");
  const navLinks = nav ? Array.from(nav.querySelectorAll("a")) : [];

  // Sincroniza aparência, estado acessível e animação de abertura do menu.
  function setMenuState(isOpen) {
    if (!menuButton || !nav) return;

    menuButton.classList.toggle("active", isOpen);
    menuButton.setAttribute("aria-expanded", String(isOpen));
    menuButton.setAttribute("aria-label", isOpen ? "Fechar menu" : "Abrir menu");

    const isScrolled = Boolean(header && header.classList.contains("is-scrolled"));

    if (isOpen) {
      nav.classList.add("open");
      if (canAnimate && introFinished) {
        gsap.killTweensOf(navLinks);
        if (isScrolled) {
          // Barra flutuante: links surgem da direita para a esquerda saindo da seta
          gsap.fromTo(navLinks, { x: 20, opacity: 0 }, {
            x: 0,
            opacity: 1,
            duration: .32,
            stagger: { each: .035, from: "end" },
            ease: "power2.out",
            clearProps: "transform,opacity"
          });
        } else {
          gsap.fromTo(navLinks, { y: 12, opacity: 0 }, {
            y: 0,
            opacity: 1,
            duration: .32,
            stagger: .045,
            ease: "power2.out",
            clearProps: "transform,opacity"
          });
        }
      }
      return;
    }

    if (canAnimate && introFinished && nav.classList.contains("open")) {
      gsap.killTweensOf(navLinks);
      if (isScrolled) {
        gsap.to(navLinks, {
          x: 16,
          opacity: 0,
          duration: .18,
          stagger: { each: .02, from: "start" },
          ease: "power2.in",
          onComplete: () => {
            nav.classList.remove("open");
            gsap.set(navLinks, { clearProps: "transform,opacity" });
          }
        });
      } else {
        gsap.to(navLinks, {
          y: -7,
          opacity: 0,
          duration: .16,
          stagger: { each: .02, from: "end" },
          onComplete: () => {
            nav.classList.remove("open");
            gsap.set(navLinks, { clearProps: "transform,opacity" });
          }
        });
      }
    } else {
      nav.classList.remove("open");
    }
  }

  // Transforma a trajetória em capítulos navegáveis, evitando um bloco longo de texto.
  const story = document.querySelector("[data-story]");
  if (story) {
    const tabs = Array.from(story.querySelectorAll("[data-story-tab]"));
    const pages = Array.from(story.querySelectorAll("[data-story-page]"));
    const nextButton = story.querySelector("[data-story-next]");
    let activeStory = 0;

    const showStory = (index) => {
      activeStory = ((index % tabs.length) + tabs.length) % tabs.length;
      tabs.forEach((tab, tabIndex) => {
        const isActive = tabIndex === activeStory;
        tab.classList.toggle("is-active", isActive);
        tab.setAttribute("aria-selected", String(isActive));
        tab.tabIndex = isActive ? 0 : -1;
      });
      pages.forEach((page, pageIndex) => {
        const isActive = pageIndex === activeStory;
        page.classList.toggle("is-active", isActive);
        page.hidden = !isActive;
        if (isActive && canAnimate) {
          gsap.fromTo(page, { y: 10, opacity: 0 }, {
            y: 0,
            opacity: 1,
            duration: .42,
            ease: "power2.out",
            clearProps: "transform,opacity"
          });
        }
      });
      if (nextButton) {
        nextButton.innerHTML = activeStory === tabs.length - 1
          ? 'Voltar ao início <span>↺</span>'
          : 'Próximo capítulo <span>→</span>';
      }
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => showStory(index));
      tab.addEventListener("keydown", (event) => {
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
        event.preventDefault();
        showStory(index + (event.key === "ArrowRight" ? 1 : -1));
        tabs[activeStory].focus();
      });
    });

    if (nextButton) {
      nextButton.addEventListener("click", () => showStory(activeStory + 1));
    }

    showStory(0);
  }

  // Mantém a primeira foto até a pessoa navegar ou iniciar a troca automática.
  const storyImageCarousel = document.querySelector("[data-story-image-carousel]");
  if (storyImageCarousel) {
    const slides = Array.from(storyImageCarousel.querySelectorAll("[data-story-image-slide]"));
    const previousButton = storyImageCarousel.querySelector("[data-story-image-prev]");
    const nextButton = storyImageCarousel.querySelector("[data-story-image-next]");
    const toggleButton = storyImageCarousel.querySelector("[data-story-image-toggle]");
    const count = storyImageCarousel.querySelector("[data-story-image-count]");
    let activeSlide = 0;
    let rotationTimer;
    let autoPlayEnabled = false;

    const stopRotation = () => {
      window.clearTimeout(rotationTimer);
      rotationTimer = undefined;
    };

    const showSlide = (index) => {
      activeSlide = ((index % slides.length) + slides.length) % slides.length;
      slides.forEach((slide, slideIndex) => {
        const isActive = slideIndex === activeSlide;
        slide.classList.toggle("is-active", isActive);
        slide.setAttribute("aria-hidden", String(!isActive));
      });
      if (count) count.textContent = `${String(activeSlide + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`;
    };

    const scheduleRotation = () => {
      stopRotation();
      if (!autoPlayEnabled || reducedMotion || !introFinished || document.hidden || slides.length < 2 || storyImageCarousel.matches(":hover") || storyImageCarousel.contains(document.activeElement)) return;
      rotationTimer = window.setTimeout(() => {
        showSlide(activeSlide + 1);
        scheduleRotation();
      }, 5500);
    };

    previousButton.addEventListener("click", () => {
      showSlide(activeSlide - 1);
      scheduleRotation();
    });
    nextButton.addEventListener("click", () => {
      showSlide(activeSlide + 1);
      scheduleRotation();
    });
    toggleButton.addEventListener("click", () => {
      autoPlayEnabled = !autoPlayEnabled;
      toggleButton.setAttribute("aria-pressed", String(autoPlayEnabled));
      toggleButton.setAttribute("aria-label", autoPlayEnabled ? "Pausar troca automática" : "Iniciar troca automática");
      toggleButton.querySelector("span").textContent = autoPlayEnabled ? "Ⅱ" : "▶";
      scheduleRotation();
    });
    storyImageCarousel.addEventListener("pointerenter", stopRotation);
    storyImageCarousel.addEventListener("pointerleave", scheduleRotation);
    storyImageCarousel.addEventListener("focusin", stopRotation);
    storyImageCarousel.addEventListener("focusout", (event) => {
      if (!storyImageCarousel.contains(event.relatedTarget)) scheduleRotation();
    });
    document.addEventListener("visibilitychange", scheduleRotation);

    showSlide(0);
    if (hasAnimatedIntro) startAutoplayAfterIntro.push(scheduleRotation);
    scheduleRotation();
  }

  // Fecha o menu após navegação, com Escape, clique fora ou ao voltar ao layout desktop.
  if (menuButton && nav) {
    menuButton.addEventListener("click", () => {
      setMenuState(menuButton.getAttribute("aria-expanded") !== "true");
    });

    navLinks.forEach((link) => {
      link.addEventListener("click", () => setMenuState(false));
    });

    document.addEventListener("click", (event) => {
      if (!nav.classList.contains("open")) return;
      if (!nav.contains(event.target) && !menuButton.contains(event.target)) {
        setMenuState(false);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") setMenuState(false);
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 900 && (!header || !header.classList.contains("is-scrolled"))) {
        setMenuState(false);
      }
    });
  }

  // Atualiza o cabeçalho ao rolar, agrupando leituras com requestAnimationFrame.
  if (header && menuButton) {
    let scrollFrame = 0;
    let activeNavSurfaceSection = null;
    const navSurfaceSections = [
      document.querySelector(".hero-stage"),
      ...Array.from(document.querySelectorAll("main > section"))
    ].filter(Boolean);

    const parseRgbColor = (value) => {
      const match = value.match(/^rgba?\(([^)]+)\)$/i);
      if (!match) return null;

      const components = match[1].split(/[\s,/]+/).filter(Boolean).map(Number);
      const rgb = components.slice(0, 3);
      const alpha = components.length > 3 ? components[3] : 1;
      if (rgb.length !== 3 || !rgb.every(Number.isFinite) || !Number.isFinite(alpha)) return null;

      return { value, rgb, alpha };
    };

    const readSurfaceColor = (styles) => {
      const backgroundColor = parseRgbColor(styles.backgroundColor);
      if (backgroundColor && backgroundColor.alpha >= .95) return backgroundColor;

      const gradientColors = styles.backgroundImage.match(/rgba?\([^)]*\)/gi) || [];
      for (let i = gradientColors.length - 1; i >= 0; i -= 1) {
        const color = parseRgbColor(gradientColors[i]);
        if (color && color.alpha >= .72) return color;
      }

      return backgroundColor && backgroundColor.alpha > 0 ? backgroundColor : null;
    };

    const getSectionSurface = (section) => readSurfaceColor(window.getComputedStyle(section))
      || readSurfaceColor(window.getComputedStyle(section, "::after"));

    const updateFloatingNavSurface = (force = false) => {
      if (window.scrollY <= 220 || !navSurfaceSections.length) return;

      const probePosition = window.scrollY + 40;
      let sectionAtProbe = navSurfaceSections[0];
      let closestDistance = Infinity;

      navSurfaceSections.forEach((section) => {
        const bounds = section.getBoundingClientRect();
        const top = bounds.top + window.scrollY;
        const bottom = bounds.bottom + window.scrollY;

        if (probePosition >= top && probePosition <= bottom) {
          sectionAtProbe = section;
          closestDistance = 0;
          return;
        }

        const distance = probePosition < top ? top - probePosition : probePosition - bottom;
        if (distance < closestDistance) {
          sectionAtProbe = section;
          closestDistance = distance;
        }
      });

      if (!force && sectionAtProbe === activeNavSurfaceSection) return;
      activeNavSurfaceSection = sectionAtProbe;

      const surface = getSectionSurface(sectionAtProbe)
        || parseRgbColor(window.getComputedStyle(document.body).backgroundColor);
      if (!surface) return;

      const bodyColor = parseRgbColor(window.getComputedStyle(document.body).backgroundColor);
      const backdrop = bodyColor ? bodyColor.rgb : [11, 17, 18];
      const composite = surface.rgb.map((channel, index) => (
        channel * surface.alpha + backdrop[index] * (1 - surface.alpha)
      ));
      const linearChannel = (channel) => {
        const normalized = channel / 255;
        return normalized <= .04045
          ? normalized / 12.92
          : ((normalized + .055) / 1.055) ** 2.4;
      };
      const luminance = .2126 * linearChannel(composite[0])
        + .7152 * linearChannel(composite[1])
        + .0722 * linearChannel(composite[2]);
      const isLightSurface = luminance > .56;

      header.style.setProperty("--scrolled-nav-surface", surface.value);
      header.style.setProperty("--scrolled-nav-ink", isLightSurface ? "#202726" : "#edf3f1");
      header.style.setProperty("--scrolled-nav-accent", isLightSurface ? "#1f7a8c" : "#88c8c3");
      header.style.setProperty("--scrolled-nav-border", isLightSurface
        ? "rgba(1, 40, 42, .16)"
        : "rgba(255, 255, 255, .16)");
      header.style.setProperty("--scrolled-nav-link-background", isLightSurface
        ? "rgba(1, 40, 42, .045)"
        : "rgba(255, 255, 255, .055)");
      header.style.setProperty("--scrolled-nav-link-border", isLightSurface
        ? "rgba(1, 40, 42, .14)"
        : "rgba(255, 255, 255, .1)");
      header.style.setProperty("--scrolled-nav-badge-background", isLightSurface
        ? "rgba(31, 122, 140, .12)"
        : "rgba(105, 184, 181, .18)");
      header.style.setProperty("--scrolled-nav-badge-ink", isLightSurface ? "#1f7a8c" : "#a9d8cd");
    };

    const updateScrollNavigation = () => {
      const isScrolled = window.scrollY > 220;
      const wasScrolled = header.classList.contains("is-scrolled");

      if (isScrolled !== wasScrolled) {
        header.classList.toggle("is-scrolled", isScrolled);
        if (isScrolled && canAnimate && introFinished) {
          gsap.fromTo(menuButton, { scale: .2, rotation: -35, opacity: 0 }, {
            scale: 1,
            rotation: 0,
            opacity: 1,
            duration: .55,
            ease: "back.out(1.8)"
          });
        }

        if (!isScrolled && menuButton.getAttribute("aria-expanded") === "true") {
          setMenuState(false);
        }
      }

      if (isScrolled) updateFloatingNavSurface(isScrolled !== wasScrolled);
    };

    window.addEventListener("scroll", () => {
      if (scrollFrame) return;
      scrollFrame = window.requestAnimationFrame(() => {
        scrollFrame = 0;
        updateScrollNavigation();
      });
    }, { passive: true });

    updateScrollNavigation();
    window.addEventListener("resize", () => updateFloatingNavSurface(true), { passive: true });
  }

  // Inicializa cada carrossel horizontal de experiências encontrado na página.
  document.querySelectorAll("[data-carousel]").forEach((carousel) => {
    const viewport = carousel.querySelector("[data-carousel-viewport]");
    const track = carousel.querySelector("[data-carousel-track]");
    const cards = Array.from(track.querySelectorAll(".experience-card"));
    const previous = carousel.querySelector("[data-carousel-prev]");
    const next = carousel.querySelector("[data-carousel-next]");
    const currentLabel = carousel.querySelector("[data-current-slide]");
    const progress = carousel.querySelector("[data-carousel-progress]");
    let activeIndex = 0;
    let drag = null;
    let autoplayTimer = null;
    let pointerInteracting = false;
    let keyboardPaused = false;

    // Calcula o deslocamento de um cartão, incluindo o espaço entre cartões.
    const stepSize = () => {
      const gap = parseFloat(window.getComputedStyle(track).columnGap) || 0;
      return (cards[0] ? cards[0].offsetWidth : 0) + gap;
    };

    // Limita a trilha ao conteúdo que pode ser exibido dentro da área visível.
    const maxOffset = () => Math.max(0, track.scrollWidth - viewport.clientWidth);
    const readX = () => {
      if (gsap) return Number(gsap.getProperty(track, "x")) || 0;
      const match = track.style.transform.match(/translate3d\((-?[\d.]+)px/);
      return match ? Number(match[1]) : 0;
    };

    // Move a trilha horizontalmente sem ultrapassar seu início ou fim.
    const placeTrack = (x, animate = true) => {
      const boundedX = Math.max(-maxOffset(), Math.min(0, x));
      if (canAnimate && animate) {
        gsap.to(track, { x: boundedX, duration: .75, ease: "power3.out", overwrite: true });
      } else if (gsap) {
        gsap.set(track, { x: boundedX });
      } else {
        track.style.transform = `translate3d(${boundedX}px, 0, 0)`;
      }
    };

    // Seleciona o cartão, posiciona a trilha e atualiza contador e progresso.
    const goTo = (index, animate = true) => {
      const lastIndex = cards.length - 1;
      activeIndex = ((index % cards.length) + cards.length) % cards.length;
      const offset = activeIndex === lastIndex ? maxOffset() : Math.min(activeIndex * stepSize(), maxOffset());
      placeTrack(-offset, animate);

      if (currentLabel) currentLabel.textContent = String(activeIndex + 1).padStart(2, "0");
      if (previous) previous.disabled = cards.length < 2;
      if (next) next.disabled = cards.length < 2;

      cards.forEach((card, index) => {
        const isActive = index === activeIndex;
        card.classList.toggle("is-active", isActive);
        if (gsap) {
          const state = {
            scale: isActive ? 1 : .985,
            opacity: isActive ? 1 : .82
          };
          if (canAnimate && animate) {
            gsap.to(card, { ...state, duration: .65, ease: "power3.out", overwrite: true });
          } else {
            gsap.set(card, state);
          }
        }
      });

      if (progress) {
        const ratio = lastIndex ? activeIndex / lastIndex : 1;
        if (canAnimate) gsap.to(progress, { scaleX: ratio, duration: .5, ease: "power2.out" });
        else if (gsap) gsap.set(progress, { scaleX: ratio });
        else progress.style.transform = `scaleX(${ratio})`;
      }
    };

    // Cancela ou agenda a troca automática respeitando interação e acessibilidade.
    const stopAutoplay = () => {
      window.clearTimeout(autoplayTimer);
      autoplayTimer = null;
    };

    const scheduleAutoplay = () => {
      stopAutoplay();
      if (reducedMotion || !introFinished || cards.length < 2 || document.hidden || keyboardPaused || carousel.matches(":hover")) return;
      autoplayTimer = window.setTimeout(() => {
        goTo(activeIndex + 1);
        scheduleAutoplay();
      }, 5000);
    };

    // Permite navegar pelos controles e pausa o avanço durante interação/foco.
    previous.addEventListener("click", () => {
      goTo(activeIndex - 1);
      scheduleAutoplay();
    });
    next.addEventListener("click", () => {
      goTo(activeIndex + 1);
      scheduleAutoplay();
    });

    carousel.addEventListener("pointerenter", stopAutoplay);
    carousel.addEventListener("pointerleave", scheduleAutoplay);
    carousel.addEventListener("pointerdown", () => {
      pointerInteracting = true;
      keyboardPaused = false;
      stopAutoplay();
    });
    carousel.addEventListener("pointerup", () => {
      pointerInteracting = false;
      scheduleAutoplay();
    });
    carousel.addEventListener("pointercancel", () => {
      pointerInteracting = false;
      scheduleAutoplay();
    });
    carousel.addEventListener("focusin", () => {
      if (pointerInteracting) return;
      keyboardPaused = true;
      stopAutoplay();
    });
    carousel.addEventListener("focusout", () => {
      window.requestAnimationFrame(() => {
        if (!carousel.contains(document.activeElement)) {
          keyboardPaused = false;
          scheduleAutoplay();
        }
      });
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopAutoplay();
      else scheduleAutoplay();
    });

    // As setas esquerda/direita também controlam o carrossel pelo teclado.
    viewport.addEventListener("keydown", (event) => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        goTo(activeIndex + 1);
        scheduleAutoplay();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        goTo(activeIndex - 1);
        scheduleAutoplay();
      }
    });

    // Apenas gestos horizontais movem a faixa; o scroll vertical continua navegando a página.
    let wheelCooldown = false;
    viewport.addEventListener("wheel", (event) => {
      const isHorizontalIntent = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      if (!isHorizontalIntent || Math.abs(event.deltaX) < 20 || wheelCooldown) return;

      event.preventDefault();
      stopAutoplay();
      goTo(activeIndex + (event.deltaX > 0 ? 1 : -1));
      scheduleAutoplay();
      wheelCooldown = true;
      window.setTimeout(() => { wheelCooldown = false; }, 360);
    }, { passive: false });

    // Registra o início do gesto para permitir arrastar os cartões com o ponteiro ou dedo ("digital").
    viewport.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      stopAutoplay();
      drag = { id: event.pointerId, startX: event.clientX, startY: event.clientY, trackX: readX(), active: false };
    });

    viewport.addEventListener("pointermove", (event) => {
      if (!drag || drag.id !== event.pointerId) return;
      const deltaX = event.clientX - drag.startX;
      const deltaY = event.clientY - drag.startY;

      if (!drag.active && Math.abs(deltaX) > 7 && Math.abs(deltaX) > Math.abs(deltaY)) {
        drag.active = true;
        viewport.classList.add("is-dragging");
        viewport.setPointerCapture(event.pointerId);
        if (gsap) gsap.killTweensOf(track);
      }

      if (drag.active) {
        event.preventDefault();
        placeTrack(drag.trackX + deltaX, false);
      }
    });

    // Ao terminar o arraste, ajusta a posição ao cartão mais próximo e restaura o ângulo suavemente.
    const finishDrag = (event) => {
      if (!drag || drag.id !== event.pointerId) return;
      if (drag.active) {
        activeIndex = Math.round(Math.abs(readX()) / Math.max(1, stepSize()));
        goTo(activeIndex);
        viewport.classList.remove("is-dragging");
      }
      drag = null;
      scheduleAutoplay();
    };

    viewport.addEventListener("pointerup", finishDrag);
    viewport.addEventListener("pointercancel", finishDrag);

    // Elevação discreta ao passar o cursor; o arraste controla apenas a trilha.
    if (canHover && canAnimate) {
      cards.forEach((card) => {
        card.addEventListener("pointerenter", () => {
          gsap.to(card, { y: -4, duration: .25, ease: "power2.out", overwrite: true });
        });
        card.addEventListener("pointerleave", () => {
          gsap.to(card, { y: 0, duration: .35, ease: "power2.out", overwrite: true });
        });
      });
    }

    goTo(0, false);
    if (hasAnimatedIntro) startAutoplayAfterIntro.push(scheduleAutoplay);
    scheduleAutoplay();
    window.addEventListener("resize", () => goTo(activeIndex, false));
  });

  // Configura o carrossel vertical com etapas da abordagem profissional.
  document.querySelectorAll("[data-vertical-carousel]").forEach((carousel) => {
    const viewport = carousel.querySelector("[data-approach-viewport]");
    const track = carousel.querySelector("[data-approach-track]");
    const cards = Array.from(track.querySelectorAll("article"));
    const previous = carousel.querySelector("[data-approach-prev]");
    const next = carousel.querySelector("[data-approach-next]");
    const currentLabel = carousel.querySelector("[data-approach-current]");
    let activeIndex = 0;
    let timer = null;
    let drag = null;
    let inView = false;
    let pointerInteracting = false;
    let keyboardPaused = false;

    // Clones nas extremidades permitem um efeito contínuo ao passar da última etapa.
    const firstClone = cards[0].cloneNode(true);
    const lastClone = cards[cards.length - 1].cloneNode(true);
    [firstClone, lastClone].forEach((clone) => {
      clone.classList.remove("is-active");
      clone.setAttribute("aria-hidden", "true");
      clone.inert = true;
    });
    track.prepend(lastClone);
    track.append(firstClone);

    // Mede a altura de cada etapa mais o espaço que a separa da próxima.
    const stepSize = () => {
      const gap = parseFloat(window.getComputedStyle(track).rowGap) || 0;
      return (cards[0] ? cards[0].offsetHeight : 0) + gap;
    };

    const peekSize = () => parseFloat(window.getComputedStyle(viewport).getPropertyValue("--approach-peek")) || 0;

    const readY = () => {
      if (gsap) return Number(gsap.getProperty(track, "y")) || 0;
      const match = track.style.transform.match(/translate3d\(0,\s*(-?[\d.]+)px/);
      return match ? Number(match[1]) : 0;
    };

    // Move a trilha vertical e aplica limites calculados com base no recorte visível.
    const placeTrack = (y, animate = true, onComplete) => {
      const step = stepSize();
      const minY = peekSize() - (cards.length + 1) * step;
      const maxY = peekSize();
      const boundedY = Math.max(minY, Math.min(maxY, y));
      if (canAnimate && animate) {
        gsap.to(track, { y: boundedY, duration: .6, ease: "power2.out", overwrite: true, onComplete });
      } else if (gsap) {
        gsap.set(track, { y: boundedY });
        if (onComplete) onComplete();
      } else {
        track.style.transform = `translate3d(0, ${boundedY}px, 0)`;
        if (onComplete) onComplete();
      }
    };

    // Ativa uma etapa e faz o reposicionamento circular entre o último e o primeiro item.
    const goTo = (index, animate = true) => {
      const previousIndex = activeIndex;
      activeIndex = ((index % cards.length) + cards.length) % cards.length;
      let trackIndex = activeIndex + 1;
      let snapIndex = null;

      if (animate && previousIndex === cards.length - 1 && activeIndex === 0) {
        trackIndex = cards.length + 1;
        snapIndex = 1;
      } else if (animate && previousIndex === 0 && activeIndex === cards.length - 1) {
        trackIndex = 0;
        snapIndex = cards.length;
      }

      const targetY = peekSize() - trackIndex * stepSize();
      placeTrack(targetY, animate, snapIndex === null ? undefined : () => {
        const snapY = peekSize() - snapIndex * stepSize();
        // Mantém o carrossel funcional mesmo se a biblioteca de animação não carregar.
        if (gsap) gsap.set(track, { y: snapY });
        else track.style.transform = `translate3d(0, ${snapY}px, 0)`;
      });
      if (currentLabel) currentLabel.textContent = String(activeIndex + 1).padStart(2, "0");

      cards.forEach((card, cardIndex) => {
        const isActive = cardIndex === activeIndex;
        card.classList.toggle("is-active", isActive);
        card.setAttribute("aria-hidden", String(!isActive));
        if (gsap) {
          const state = {
            scale: isActive ? 1 : .985,
            opacity: isActive ? 1 : .58
          };
          if (canAnimate && animate) {
            gsap.to(card, { ...state, duration: .55, ease: "power2.out", overwrite: true });
          } else {
            gsap.set(card, state);
          }
        }
      });
    };

    // Controla a reprodução automática apenas quando o carrossel está disponível.
    const stopAutoplay = () => {
      window.clearTimeout(timer);
      timer = null;
    };

    const scheduleAutoplay = () => {
      stopAutoplay();
      if (reducedMotion || !introFinished || !inView || document.hidden || keyboardPaused || carousel.matches(":hover")) return;
      timer = window.setTimeout(() => {
        goTo(activeIndex + 1);
        scheduleAutoplay();
      }, 5000);
    };

    // Oferece controles, teclado e suporte a arraste vertical para navegar nas etapas.
    previous.addEventListener("click", () => {
      goTo(activeIndex - 1);
      scheduleAutoplay();
    });
    next.addEventListener("click", () => {
      goTo(activeIndex + 1);
      scheduleAutoplay();
    });

    carousel.addEventListener("pointerenter", stopAutoplay);
    carousel.addEventListener("pointerleave", scheduleAutoplay);
    carousel.addEventListener("pointerdown", () => {
      pointerInteracting = true;
      keyboardPaused = false;
      stopAutoplay();
    });
    carousel.addEventListener("pointerup", () => {
      pointerInteracting = false;
      scheduleAutoplay();
    });
    carousel.addEventListener("pointercancel", () => {
      pointerInteracting = false;
      scheduleAutoplay();
    });
    carousel.addEventListener("focusin", () => {
      if (pointerInteracting) return;
      keyboardPaused = true;
      stopAutoplay();
    });
    carousel.addEventListener("focusout", () => {
      window.requestAnimationFrame(() => {
        if (!carousel.contains(document.activeElement)) {
          keyboardPaused = false;
          scheduleAutoplay();
        }
      });
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopAutoplay();
      else scheduleAutoplay();
    });

    viewport.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        goTo(activeIndex + 1);
        scheduleAutoplay();
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        goTo(activeIndex - 1);
        scheduleAutoplay();
      }
    });

    // Distingue o arraste vertical de um movimento horizontal ou de um clique.
    viewport.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      stopAutoplay();
      drag = { id: event.pointerId, startY: event.clientY, startX: event.clientX, trackY: readY(), active: false };
    });

    viewport.addEventListener("pointermove", (event) => {
      if (!drag || drag.id !== event.pointerId) return;
      const deltaY = event.clientY - drag.startY;
      const deltaX = event.clientX - drag.startX;

      if (!drag.active && Math.abs(deltaY) > 7 && Math.abs(deltaY) > Math.abs(deltaX)) {
        drag.active = true;
        viewport.classList.add("is-dragging");
        viewport.setPointerCapture(event.pointerId);
        if (gsap) gsap.killTweensOf(track);
      }

      if (drag.active) {
        event.preventDefault();
        placeTrack(drag.trackY + deltaY, false);
      }
    });

    const finishDrag = (event) => {
      if (!drag || drag.id !== event.pointerId) return;
      if (drag.active) {
        const trackIndex = Math.round((peekSize() - readY()) / Math.max(1, stepSize()));
        goTo(trackIndex - 1);
        viewport.classList.remove("is-dragging");
      }
      drag = null;
      scheduleAutoplay();
    };

    viewport.addEventListener("pointerup", finishDrag);
    viewport.addEventListener("pointercancel", finishDrag);

    // Só avança automaticamente quando o carrossel está visível na tela.
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        if (inView) scheduleAutoplay();
        else stopAutoplay();
      }, { threshold: .35 });
      observer.observe(carousel);
    } else {
      inView = true;
    }

    goTo(0, false);
    if (hasAnimatedIntro) startAutoplayAfterIntro.push(scheduleAutoplay);
    scheduleAutoplay();
    window.addEventListener("resize", () => goTo(activeIndex, false));
  });

  // Define as animações de entrada, rolagem e interação dos elementos da página.
  function startPageAnimations() {
    if (!canAnimate) return;

    // Anima a apresentação inicial do texto e da navegação.
    gsap.fromTo(".hero-copy > *", { y: 18, autoAlpha: 0 }, {
      y: 0,
      autoAlpha: 1,
      duration: .6,
      stagger: .08,
      ease: "power2.out",
      delay: .08,
      clearProps: "transform,opacity,visibility"
    });

    // A marca do cabeçalho aparece quando o símbolo da abertura chega até ela.
    gsap.fromTo(".header .brand", { autoAlpha: 0 }, {
      autoAlpha: 1,
      duration: .35,
      delay: hasAnimatedIntro ? .98 : 0,
      ease: "power2.out",
      clearProps: "opacity,visibility"
    });

    gsap.fromTo(".header .menu-toggle, .header .nav > *", { y: -10, autoAlpha: 0 }, {
      y: 0,
      autoAlpha: 1,
      duration: .5,
      stagger: .05,
      ease: "power2.out",
      clearProps: "transform,opacity,visibility"
    });

    gsap.fromTo(".whatsapp-float", { y: 14, autoAlpha: 0 }, {
      y: 0,
      autoAlpha: 1,
      duration: .5,
      delay: .18,
      ease: "power2.out",
      clearProps: "transform,opacity,visibility"
    });

    gsap.fromTo(".hero-photo", { clipPath: "inset(0 0 100% 0)", autoAlpha: 0 }, {
      clipPath: "inset(0 0 0% 0)",
      autoAlpha: 1,
      duration: .85,
      ease: "power2.inOut",
      clearProps: "clipPath,opacity,visibility"
    });

    gsap.fromTo(".hero-stamp", { scale: .92, autoAlpha: 0 }, {
      scale: 1,
      autoAlpha: 1,
      duration: .55,
      ease: "power2.out",
      clearProps: "transform,opacity,visibility"
    });

    gsap.fromTo(".hero-caption, .hero-bottom-label", { y: 10, autoAlpha: 0 }, {
      y: 0,
      autoAlpha: 1,
      duration: .5,
      stagger: .08,
      ease: "power2.out",
      clearProps: "transform,opacity,visibility"
    });

    gsap.to(".hero-orbit", { autoAlpha: 1, duration: .45, ease: "power2.out" });
    gsap.to(".hero-stamp", {
      y: -4,
      duration: 4,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut",
      delay: 1.2
    });
    gsap.to(".hero-orbit", { rotation: 360, duration: 40, repeat: -1, ease: "none" });

    // Anima os conteúdos quando entram na tela e aplica efeitos ligados à rolagem.
    if (window.ScrollTrigger) {
      gsap.utils.toArray(
        ".intro-inner > *, .section-heading, .audience-card, .about-image, .career-milestones li, .services-heading > *, .service-footnote, .individual-heading > *, .individual-console, .experiences-heading > *, .experience-card, .carousel-toolbar, .carousel-progress, .proof-heading > *, .proof-card, .proof-note, .approach-grid > *, .approach-steps > *, .quote-inner > *, .contact-inner > *, .contact-choice, .contact-details > *, .contact-links > *"
      ).forEach((element) => {
        gsap.from(element, {
          y: 18,
          autoAlpha: 0,
          duration: .55,
          ease: "power2.out",
          clearProps: "transform,opacity,visibility",
          scrollTrigger: { trigger: element, start: "top 88%", once: true }
        });
      });

      gsap.fromTo(".footer > *", { y: 18, autoAlpha: 0 }, {
        y: 0,
        autoAlpha: 1,
        duration: .55,
        stagger: .08,
        ease: "power2.out",
        clearProps: "transform,opacity,visibility",
        scrollTrigger: { trigger: ".footer", start: "top bottom", once: true }
      });

      gsap.utils.toArray(".service-card").forEach((card, index) => {
        gsap.from(card, {
          y: 14,
          duration: .55,
          delay: (index % 2) * .06,
          ease: "power2.out",
          clearProps: "transform",
          scrollTrigger: { trigger: card, start: "top 90%", once: true }
        });
      });

      gsap.utils.toArray(".eyebrow-line").forEach((line) => {
        gsap.fromTo(line, { scaleX: 0, transformOrigin: "left center" }, {
        scaleX: 1,
        duration: .7,
        ease: "power2.out",
        scrollTrigger: { trigger: line, start: "top 90%", once: true }
        });
      });

      // Revela a foto, destaca o selo e apresenta os textos em sequência.
      gsap.timeline({
        scrollTrigger: { trigger: "#sobre", start: "top 76%", once: true }
      })
        .from("#sobre .about-image img", {
          clipPath: "inset(100% 0 0 0)",
          duration: .8,
          ease: "power2.inOut",
          clearProps: "clipPath"
        })
        .from("#sobre .story-image-controls", {
          x: -24,
          y: 12,
          rotation: -5,
          autoAlpha: 0,
          duration: .65,
          ease: "back.out(1.5)"
        }, "-=.42")
        .from("#sobre .about-copy > *", {
          y: 22,
          autoAlpha: 0,
          duration: .55,
          stagger: .08,
          ease: "power2.out",
          clearProps: "transform,opacity,visibility"
        }, "-=.2");

      // Barra de progresso de rolagem no topo da página conectada à rolagem
      const progressBar = document.querySelector(".scroll-progress-bar");
      if (progressBar) {
        gsap.to(progressBar, {
          scaleX: 1,
          ease: "none",
          scrollTrigger: {
            trigger: document.body,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.15
          }
        });
      }

      // Mantém um único movimento ambiente no fundo da citação.
      const quoteShape = document.querySelector(".quote-shape");
      if (quoteShape) {
        gsap.to(quoteShape, {
          x: 120,
          y: -70,
          rotation: 30,
          ease: "none",
          scrollTrigger: {
            trigger: ".quote-section",
            start: "top bottom",
            end: "bottom top",
            scrub: 1.5
          }
        });
      }

      window.ScrollTrigger.refresh();
    }

    // Interações discretas para manter os cartões responsivos sem distorção 3D.
    if (canHover && canAnimate) {
      document.querySelectorAll(".service-card").forEach((card) => {
        card.addEventListener("pointermove", (event) => {
          const bounds = card.getBoundingClientRect();
          card.style.setProperty("--spot-x", `${event.clientX - bounds.left}px`);
          card.style.setProperty("--spot-y", `${event.clientY - bounds.top}px`);
        });

        card.addEventListener("pointerenter", () => {
          gsap.to(card, { y: -3, duration: .22, ease: "power2.out", overwrite: true });
        });
        card.addEventListener("pointerleave", () => {
          gsap.to(card, { y: 0, duration: .28, ease: "power2.out", overwrite: true });
        });
      });

      document.querySelectorAll(".hero-photo, .about-image").forEach((frame) => {
        const image = frame.querySelector("img");
        frame.addEventListener("pointerenter", () => {
          gsap.to(image, { scale: 1.025, duration: .4, ease: "power2.out", overwrite: true });
        });
        frame.addEventListener("pointerleave", () => {
          gsap.to(image, { scale: 1, duration: .4, ease: "power2.out", overwrite: true });
        });
      });
    }
  }

  // Sem tela de introdução animada, inicia os efeitos assim que o documento está pronto.
  if (!hasAnimatedIntro) startPageAnimations();

  // Console interativo da seção Desenvolvimento Individual.
  const individualConsole = document.querySelector("[data-individual-console]");
  if (individualConsole) {
    const tabs = Array.from(individualConsole.querySelectorAll("[data-ind-tab]"));
    const panels = Array.from(individualConsole.querySelectorAll("[data-ind-panel]"));
    const counter = individualConsole.querySelector("[data-ind-current]");
    const meter = individualConsole.querySelector("[data-ind-meter]");
    const prevBtn = individualConsole.querySelector("[data-ind-prev]");
    const nextBtn = individualConsole.querySelector("[data-ind-next]");
    const stage = individualConsole.querySelector("[data-ind-stage]");
    let currentIndex = 0;

    const updateIndicator = () => {
      const activeTab = tabs[currentIndex];
      if (!activeTab) return;
      if (window.matchMedia("(max-width: 1020px)").matches) {
        individualConsole.style.setProperty("--indicator-left", `${activeTab.offsetLeft}px`);
        individualConsole.style.setProperty("--indicator-width", `${activeTab.offsetWidth}px`);
      } else {
        individualConsole.style.setProperty("--indicator-top", `${activeTab.offsetTop}px`);
        individualConsole.style.setProperty("--indicator-height", `${activeTab.offsetHeight}px`);
      }
    };

    const activateTab = (nextIndex, focusTab = false) => {
      const total = tabs.length;
      currentIndex = (nextIndex + total) % total;
      individualConsole.style.setProperty("--active-index", String(currentIndex));

      tabs.forEach((tab, index) => {
        const isActive = index === currentIndex;
        tab.classList.toggle("is-active", isActive);
        tab.setAttribute("aria-selected", isActive ? "true" : "false");
        tab.tabIndex = isActive ? 0 : -1;
        if (isActive && focusTab) tab.focus();
      });

      panels.forEach((panel, index) => {
        const isActive = index === currentIndex;
        panel.classList.toggle("is-active", isActive);
        panel.hidden = !isActive;
      });

      if (counter) counter.textContent = String(currentIndex + 1).padStart(2, "0");
      if (meter) meter.style.transform = `scaleX(${(currentIndex + 1) / total})`;
      updateIndicator();
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => activateTab(index));
      tab.addEventListener("keydown", (event) => {
        if (event.key === "ArrowDown" || event.key === "ArrowRight") {
          event.preventDefault();
          activateTab(index + 1, true);
        } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
          event.preventDefault();
          activateTab(index - 1, true);
        } else if (event.key === "Home") {
          event.preventDefault();
          activateTab(0, true);
        } else if (event.key === "End") {
          event.preventDefault();
          activateTab(tabs.length - 1, true);
        }
      });
    });

    if (prevBtn) prevBtn.addEventListener("click", () => activateTab(currentIndex - 1));
    if (nextBtn) nextBtn.addEventListener("click", () => activateTab(currentIndex + 1));

    if (stage && canHover) {
      stage.addEventListener("pointermove", (event) => {
        const rect = stage.getBoundingClientRect();
        const x = ((event.clientX - rect.left) / rect.width) * 100;
        const y = ((event.clientY - rect.top) / rect.height) * 100;
        stage.style.setProperty("--stage-x", `${x.toFixed(1)}%`);
        stage.style.setProperty("--stage-y", `${y.toFixed(1)}%`);
      });
    }

    activateTab(0);
    window.addEventListener("resize", updateIndicator, { passive: true });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(updateIndicator);
    }
  }

  // Trilho diagnóstico da seção Quando a Liderança Não Acompanha (acionado pelo cursor).
  const audienceStream = document.querySelector("[data-audience-stream]");
  if (audienceStream) {
    const rows = Array.from(audienceStream.querySelectorAll("[data-audience-row]"));
    const nodes = rows.map((row) => row.querySelector(".audience-node"));
    let activeIndex = -1;
    let centers = [];
    let firstCenter = 0;

    const measureRail = () => {
      if (!rows.length || !nodes.every(Boolean)) return;

      const streamRect = audienceStream.getBoundingClientRect();
      centers = nodes.map((node) => {
        const r = node.getBoundingClientRect();
        return r.top - streamRect.top + r.height / 2;
      });

      firstCenter = centers[0];
      const lastCenter = centers[centers.length - 1];
      const totalSpan = Math.max(lastCenter - firstCenter, 0);

      audienceStream.style.setProperty("--rail-top", `${firstCenter.toFixed(1)}px`);
      audienceStream.style.setProperty("--rail-height", `${totalSpan.toFixed(1)}px`);

      const fillHeight = activeIndex >= 0 ? Math.max(0, centers[activeIndex] - firstCenter) : 0;
      audienceStream.style.setProperty("--rail-fill", `${fillHeight.toFixed(1)}px`);
    };

    const setActiveRow = (index) => {
      activeIndex = index;
      const fillHeight = activeIndex >= 0 && centers[activeIndex] !== undefined
        ? Math.max(0, centers[activeIndex] - firstCenter)
        : 0;
      audienceStream.style.setProperty("--rail-fill", `${fillHeight.toFixed(1)}px`);

      rows.forEach((row, idx) => {
        const isPassed = activeIndex >= 0 && idx < activeIndex;
        const isCurrent = idx === activeIndex;
        row.classList.toggle("is-passed", isPassed);
        row.classList.toggle("is-current", isCurrent);
        row.classList.toggle("is-focused", isCurrent);
      });
    };

    rows.forEach((row, index) => {
      row.addEventListener("pointerenter", () => setActiveRow(index));
      row.addEventListener("focusin", () => setActiveRow(index));
      row.addEventListener("click", () => setActiveRow(index));

      if (canHover) {
        row.addEventListener("pointermove", (event) => {
          const rect = row.getBoundingClientRect();
          const x = ((event.clientX - rect.left) / rect.width) * 100;
          row.style.setProperty("--row-x", `${x.toFixed(1)}%`);
        });
      }
    });

    audienceStream.addEventListener("pointerleave", () => setActiveRow(-1));
    audienceStream.addEventListener("focusout", (event) => {
      if (!audienceStream.contains(event.relatedTarget)) {
        setActiveRow(-1);
      }
    });

    measureRail();
    setActiveRow(-1);
    window.addEventListener("resize", measureRail, { passive: true });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(measureRail);
    }
  }
});

// =========================================================
// CAMADA TECNOLÓGICA — independente do código acima e do GSAP.
// Todos os elementos criados aqui são decorativos (aria-hidden).
// =========================================================
document.addEventListener("DOMContentLoaded", () => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // Cantoneiras de enquadramento nas fotos.
  document.querySelectorAll(".hero-photo, .about-image").forEach((photo) => {
    const frame = document.createElement("span");
    frame.className = "tech-frame";
    frame.setAttribute("aria-hidden", "true");
    photo.appendChild(frame);
  });

  // Borda luminosa que acompanha o cursor (os cartões de serviço já fazem isso acima).
  if (canHover) {
    document.querySelectorAll(".proof-card, .contact-choice").forEach((card) => {
      card.addEventListener("pointermove", (event) => {
        const bounds = card.getBoundingClientRect();
        card.style.setProperty("--spot-x", `${event.clientX - bounds.left}px`);
        card.style.setProperty("--spot-y", `${event.clientY - bounds.top}px`);
      });
    });
  }

  if ("IntersectionObserver" in window) {
    // Marca no menu a seção que está no meio da tela.
    const links = new Map();
    document.querySelectorAll('.nav a[href^="#"]').forEach((link) => {
      const section = document.querySelector(link.getAttribute("href"));
      if (section) links.set(section, link);
    });
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const link = links.get(entry.target);
        if (entry.isIntersecting) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      });
    }, { rootMargin: "-50% 0px -50% 0px" });
    links.forEach((link, section) => spy.observe(section));

    // Recolhe o WhatsApp flutuante quando o contato ou o rodapé estão visíveis.
    const floatButton = document.querySelector(".whatsapp-float");
    const endAreas = document.querySelectorAll("#contato, .footer-wrap-dark");
    if (floatButton && endAreas.length) {
      const visible = new Set();
      const tuck = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) visible.add(entry.target);
          else visible.delete(entry.target);
        });
        floatButton.classList.toggle("is-tucked", visible.size > 0);
      }, { rootMargin: "0px 0px -25% 0px" });
      endAreas.forEach((area) => tuck.observe(area));
    }
  }

  // Rede de conexões do hero: pontos (pessoas) ligados entre si e ao cursor.
  const stage = document.querySelector(".hero-stage");
  const canvas = document.createElement("canvas");
  const context = stage && canvas.getContext("2d");
  if (!context) return;

  canvas.className = "tech-network";
  canvas.setAttribute("aria-hidden", "true");
  stage.prepend(canvas);

  const LINK_DISTANCE = 150;
  const POINTER_DISTANCE = 210;
  const pointer = { x: -9999, y: -9999 };
  let width = 0;
  let height = 0;
  let nodes = [];
  let frame = 0;
  let lastTime = 0;
  let onScreen = true;

  const line = (a, b, alpha) => {
    context.strokeStyle = `rgba(143, 230, 223, ${alpha})`;
    context.beginPath();
    context.moveTo(a.x, a.y);
    context.lineTo(b.x, b.y);
    context.stroke();
  };

  const draw = (time) => {
    context.clearRect(0, 0, width, height);
    context.lineWidth = 1;

    nodes.forEach((node, i) => {
      for (let j = i + 1; j < nodes.length; j += 1) {
        const other = nodes[j];
        const distance = Math.hypot(node.x - other.x, node.y - other.y);
        if (distance >= LINK_DISTANCE) continue;
        line(node, other, (1 - distance / LINK_DISTANCE) * .34);

        // Um sinal percorre parte das conexões.
        if (!reducedMotion && (i + j) % 6 === 0) {
          const progress = (time / 2600 + i * .17) % 1;
          context.fillStyle = `rgba(210, 255, 250, ${(1 - distance / LINK_DISTANCE) * .9})`;
          context.beginPath();
          context.arc(node.x + (other.x - node.x) * progress, node.y + (other.y - node.y) * progress, 1.5, 0, Math.PI * 2);
          context.fill();
        }
      }

      const toPointer = Math.hypot(node.x - pointer.x, node.y - pointer.y);
      if (toPointer < POINTER_DISTANCE) line(node, pointer, (1 - toPointer / POINTER_DISTANCE) * .55);

      context.fillStyle = "rgba(143, 230, 223, .75)";
      context.beginPath();
      context.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
      context.fill();
    });
  };

  const tick = (time) => {
    const delta = Math.min(time - lastTime, 50) / 16.7;
    lastTime = time;
    nodes.forEach((node) => {
      node.x += node.vx * delta;
      node.y += node.vy * delta;
      if (node.x < 0 || node.x > width) node.vx = Math.abs(node.vx) * (node.x < 0 ? 1 : -1);
      if (node.y < 0 || node.y > height) node.vy = Math.abs(node.vy) * (node.y < 0 ? 1 : -1);
    });
    draw(time);
    frame = window.requestAnimationFrame(tick);
  };

  // Só anima com o hero visível e a aba ativa, para poupar bateria.
  const updateLoop = () => {
    window.cancelAnimationFrame(frame);
    if (reducedMotion || !onScreen || document.hidden) return;
    lastTime = window.performance.now();
    frame = window.requestAnimationFrame(tick);
  };

  const resize = () => {
    const nextWidth = stage.clientWidth;
    const nextHeight = stage.clientHeight;
    if (nextWidth === width && nextHeight === height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const count = Math.max(18, Math.min(72, Math.round(nextWidth * nextHeight / 19000)));

    if (nodes.length !== count) {
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * nextWidth,
        y: Math.random() * nextHeight,
        vx: (Math.random() - .5) * .36,
        vy: (Math.random() - .5) * .36,
        radius: Math.random() < .14 ? 3.2 : 1.6
      }));
    } else {
      nodes.forEach((node) => {
        node.x *= nextWidth / width;
        node.y *= nextHeight / height;
      });
    }

    width = nextWidth;
    height = nextHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw(0);
  };

  if (canHover && !reducedMotion) {
    stage.addEventListener("pointermove", (event) => {
      const bounds = stage.getBoundingClientRect();
      pointer.x = event.clientX - bounds.left;
      pointer.y = event.clientY - bounds.top;
    }, { passive: true });
    stage.addEventListener("pointerleave", () => {
      pointer.x = -9999;
      pointer.y = -9999;
    });
  }

  resize();
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(stage);
  else window.addEventListener("resize", resize, { passive: true });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      updateLoop();
    }).observe(stage);
  }
  document.addEventListener("visibilitychange", updateLoop);
  updateLoop();
});
